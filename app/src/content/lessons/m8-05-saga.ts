import type { Lesson } from '../../types';

export const m8_05_saga: Lesson = {
  slug: 'm8-05-saga',
  module: 8,
  order: 5,
  code: '8.5',
  simulator: 'saga-compensation',
  title: 'Service Discovery & Saga Pattern',
  subtitle: 'Tìm địa chỉ IP động của hàng trăm container bằng Service Registry & Internal DNS (Docker/Kubernetes); lý giải vì sao ACID & 2PC bất lực xuyên nhiều DB; làm chủ Saga Choreography vs Orchestration, Pivot Transaction, Semantic Lock và chuỗi Giao dịch bù trừ (Compensating Transaction).',
  minutes: 25,
  level: 'advanced',
  practicalGoal: {
    goal: 'Thiết kế được cơ chế tìm kiếm dịch vụ động (Service Discovery trên Docker/Kubernetes) và điều phối giao dịch phân tán xuyên nhiều Microservices bằng Saga Pattern để đảm bảo không bao giờ để lại "dữ liệu mồ côi" (đã trừ tiền nhưng không có vé, hoặc giữ phòng mãi mãi không nhả) khi bước cuối thất bại.',
    applications: [
      {
        situation: 'Hệ thống Microservices trên Kubernetes bật/tắt pod Auto-Scale liên tục khiến IP nội bộ đổi mới mỗi vài phút — dịch vụ `Order` cần gọi `Flight` và `Payment` mà không bị lỗi sai địa chỉ',
        howYouUseIt: 'Áp dụng **Server-Side Service Discovery** (Kubernetes Service + CoreDNS + `Readiness Probe`) để gọi qua tên logic ổn định `http://flight-svc:8080`, tự động loại bỏ pod lỗi khỏi danh sách định tuyến.',
      },
      {
        situation: 'Khách đặt combo du lịch Phú Quốc (Vé máy bay + Phòng khách sạn + Trừ tiền ví MoMo/Thẻ tín dụng) xuyên 3 Database độc lập — bước 3 thẻ hết tiền nhưng vé và phòng đã lỡ commit!',
        howYouUseIt: 'Triển khai **Saga Orchestration** phân loại rõ 3 nhóm bước (**Compensatable → Pivot → Retriable**), tự động chạy chuỗi bù trừ ngược `C2: CancelHotel → C1: CancelFlight` có tính **Idempotent** và Retry bền bỉ.',
      },
      {
        situation: 'Một giao dịch đặt vé bị treo lơ lửng ở trạng thái `PENDING` suốt 3 tiếng vì gói phản hồi từ cổng thanh toán bị rớt mạng hoặc Orchestrator restart giữa chừng',
        howYouUseIt: 'Ghi nhật ký chuyển trạng thái bền bỉ (**Saga Execution Log** như Temporal / bảng `saga_instances`) kết hợp **Step Timeout + Active Reconciliation** chủ động hỏi lại trạng thái thanh toán để đi tiếp hoặc bù trừ sạch sẽ.',
      },
    ],
    usedBy: ['Backend Developer', 'System Architect', 'DevOps / SRE', 'Tech Lead'],
  },
  outcomes: [
    'Phân biệt cơ chế **Client-Side vs Server-Side Service Discovery** (Consul/Eureka vs Kubernetes CoreDNS + kube-proxy) và hiểu cạm bẫy L4 Load Balancing với kết nối gRPC dài',
    'Lý giải từ gốc vì sao không thể dùng **ACID Transaction** hay khóa phân tán **Two-Phase Commit (2PC)** trong kiến trúc Database-per-Service có gọi đối tác bên ngoài',
    'Thiết kế quy trình **Saga Pattern** hoàn chỉnh gồm 3 nhóm bước của Chris Richardson (**Compensatable → Pivot → Retriable**), **Semantic Lock** khắc phục thiếu Isolation và chuỗi **Idempotent Compensating Transactions**',
    'Chọn đúng giữa **Saga Choreography** (hướng sự kiện 2–3 bước) và **Saga Orchestration** (State Machine / Temporal cho luồng phức tạp ≥ 4 bước) kèm cơ chế hồi phục khi Orchestrator crash',
  ],
  nodes: [
    { id: 'dns', kind: 'dns', label: 'Service Registry / K8s DNS', sublabel: 'flight-svc → 10.244.1.8', x: 495, y: 95 },
    { id: 'orch', kind: 'server', label: 'Saga Orchestrator', sublabel: 'Điều phối Tour #77', x: 140, y: 235 },
    { id: 'flight', kind: 'server', label: 'Flight Service + DB', sublabel: '1. Giữ vé máy bay', x: 400, y: 235 },
    { id: 'hotel', kind: 'server', label: 'Hotel Service + DB', sublabel: '2. Đặt phòng khách sạn', x: 640, y: 235 },
    { id: 'pay', kind: 'db', label: 'Payment Service + DB', sublabel: '3. Trừ tiền (Pivot!)', x: 865, y: 235 },
    { id: 'bus', kind: 'queue', label: 'Event / Command Bus', sublabel: 'Bền bỉ + Retry bù trừ', x: 495, y: 375 },
    { id: 'state', kind: 'db', label: 'Saga State Log', sublabel: 'Lưu tiến độ + Timeout', x: 140, y: 375 },
  ],
  edges: [
    { from: 'orch', to: 'dns', label: 'Tra IP động container', dashed: true },
    { from: 'orch', to: 'state', label: 'Ghi bền bỉ trạng thái', dashed: true },
    { from: 'orch', to: 'flight', label: 'Đặt vé / Hủy vé' },
    { from: 'flight', to: 'hotel', label: 'Bước 2', dashed: true },
    { from: 'hotel', to: 'pay', label: 'Bước 3', dashed: true },
    { from: 'orch', to: 'bus', label: 'Command & Event' },
    { from: 'bus', to: 'flight', label: 'Flight Cmd/Evt' },
    { from: 'bus', to: 'hotel', label: 'Hotel Cmd/Evt' },
    { from: 'bus', to: 'pay', label: 'Payment Cmd/Evt' },
  ],
  steps: [
    {
      title: 'Bài toán #1: Khi Container sinh ra, chết đi và đổi địa chỉ IP mỗi vài phút!',
      shortTitle: 'IP đổi động',
      phase: 'problem',
      body: 'Trong hệ thống Monolith cũ, máy chủ sống cả năm với 1 IP tĩnh (`192.168.1.10`). Nhưng trên Docker hay Kubernetes, khi Auto-Scaling bật thêm 5 pod `flight-svc` hoặc thay pod cũ bị lỗi, **IP nội bộ thay đổi liên tục**! Nếu bạn hardcode IP `10.244.1.8` vào file cấu hình, đúng 5 phút sau pod đó restart sang `10.244.2.19` là toàn bộ luồng đặt vé gãy ngay lập tức!',
      visibleNodes: ['orch', 'flight'],
      highlight: ['flight'],
      packets: [
        { from: 'orch', to: 'flight', type: 'error', label: 'Gọi IP cứng 10.244.1.8 → Connection Refused!' },
      ],
      metrics: { 'Tuổi thọ IP Container': 'Tạm thời (Ephemeral)', 'Hardcode IP?': 'Cấm tuyệt đối!' },
    },
    {
      title: 'Giải pháp Service Discovery: Gọi bằng tên logic qua Registry & Internal DNS!',
      shortTitle: 'Service Disc.',
      phase: 'setup',
      body: 'Nhờ **Service Discovery** (CoreDNS + Kubernetes Service, Docker Embedded DNS, Consul hoặc Eureka), mọi pod mới sinh ra đều tự động đăng ký IP kèm kiểm tra sức khỏe (**Readiness Probe**). Dịch vụ gọi chỉ cần dùng tên logic bất biến **`http://flight-svc:8080`** — nền tảng tự phân giải sang danh sách các IP đang khỏe mạnh và tự động loại pod bị bệnh ra khỏi vòng quay!',
      callouts: [
        {
          kind: 'key',
          title: 'Server-Side vs Client-Side Discovery',
          text: 'Hiện đại nhất là **Server-Side Discovery** (Kubernetes Service + CoreDNS): code Go, Node.js hay Python chỉ gọi 1 URL DNS bình thường, hoàn toàn không cần nhúng thư viện Discovery vào app!',
        },
      ],
      visibleNodes: ['orch', 'dns', 'flight'],
      highlight: ['dns'],
      packets: [
        { from: 'orch', to: 'dns', type: 'dns', label: 'IP đang khỏe của flight-svc?' },
        { from: 'dns', to: 'orch', type: 'response', label: 'ClusterIP → 10.244.2.19, 10.244.3.4' },
        { from: 'orch', to: 'flight', type: 'request', label: 'Gọi tới IP khỏe thành công!' },
      ],
      metrics: { 'Cơ chế K8s/Docker': 'Internal DNS + Health Check', 'Độc lập ngôn ngữ': '100% ở Server-Side' },
    },
    {
      title: 'Bài toán #2: Đặt Tour = Vé máy bay + Khách sạn + Trừ tiền trên 3 Database tách biệt!',
      shortTitle: 'Lỗi đa DB',
      phase: 'problem',
      body: 'Mỗi Microservice sở hữu 1 Database riêng (`Flight DB`, `Hotel DB`, `Payment DB`), thậm chí gọi ra hãng bay bên ngoài! Bạn **KHÔNG THỂ** chạy `BEGIN TRANSACTION ... ROLLBACK` của SQL xuyên 3 máy chủ khác nhau. Còn giao thức khóa 2 pha **Two-Phase Commit (2PC)** thì khóa bảng xuyên mạng khiến cả 3 DB treo nghẽn cực chậm và sập khi Coordinator chết!',
      callouts: [
        {
          kind: 'myth',
          title: 'Tại sao Senior tránh xa 2PC trong Microservices?',
          text: '2PC giữ khóa (blocking lock) trên nhiều DB trong lúc chờ mạng → giảm thông lượng thê thảm, tạo Single Point of Failure ở Coordinator và hoàn toàn bất lực trước NoSQL hay API ngân hàng ngoài!',
        },
      ],
      visibleNodes: ['orch', 'flight', 'hotel', 'pay'],
      highlight: ['flight', 'hotel', 'pay'],
      packets: [
        { from: 'orch', to: 'flight', type: 'request', label: 'T1: Đặt vé (Đã Commit DB1)' },
        { from: 'flight', to: 'hotel', type: 'request', label: 'T2: Đặt phòng (Đã Commit DB2)' },
        { from: 'hotel', to: 'pay', type: 'error', label: 'T3: Thẻ hết tiền! Làm sao hoàn tác T1 & T2?' },
      ],
      metrics: { 'SQL ROLLBACK đa DB': 'Bất khả thi', '2PC (XA)': 'Blocking Lock, không scale được' },
    },
    {
      title: 'Giải pháp Saga Pattern: Chuỗi giao dịch cục bộ (`T1 → T2 → T3`) + Nhật ký bền bỉ!',
      shortTitle: 'Luồng thuận',
      phase: 'solution',
      body: '**Saga Pattern** phá một giao dịch phân tán lớn thành chuỗi các **Local ACID Transaction (`T1 → T2 → T3`)**. Trước khi ra lệnh từng bước, **Saga Orchestrator** luôn ghi tiến độ xuống **`Saga State Log`** (để nếu chính Orchestrator bị mất điện vẫn biết đang chạy tới đâu!). Song song, MỌI bước `Ti` trước bước thanh toán đều phải chuẩn bị sẵn 1 **Giao dịch bù trừ (`Ci`)** để hoàn tác về mặt nghiệp vụ.',
      visibleNodes: ['orch', 'state', 'bus', 'flight', 'hotel', 'pay'],
      highlight: ['orch', 'state', 'flight', 'hotel'],
      packets: [
        { from: 'orch', to: 'state', type: 'event', label: 'Log: SAGA_STARTED (Tour #77)' },
        { from: 'orch', to: 'bus', type: 'request', label: 'T1: ReserveFlight (PENDING)' },
        { from: 'bus', to: 'flight', type: 'response', label: 'T1 OK → Tiếp T2: ReserveHotel' },
        { from: 'bus', to: 'hotel', type: 'response', label: 'T2 OK → Tiếp T3: ChargeCard...' },
      ],
      metrics: { 'T1 (Giữ vé)': 'Bù trừ C1 = CancelFlight', 'T2 (Giữ phòng)': 'Bù trừ C2 = CancelHotel' },
    },
    {
      title: 'Điểm bản lề (Pivot Transaction): Bước Thanh toán quyết định đi tiếp hay quay đầu!',
      shortTitle: 'Pivot & Undo',
      phase: 'problem',
      body: 'Trong mọi quy trình Saga, **Thanh toán (`T3: ChargeCard`)** là **Pivot Transaction** (điểm không quay đầu). Nếu `T3` thành công → chắc chắn phải chốt xác nhận vé & gửi email (`Retriable`). Ngược lại, ở đây ngân hàng báo **thẻ không đủ hạn mức (`PaymentFailed`)** → Orchestrator ghi log `COMPENSATING` và lập tức kích hoạt luồng quay đầu hoàn tác!',
      visibleNodes: ['orch', 'state', 'bus', 'pay'],
      highlight: ['pay', 'orch'],
      packets: [
        { from: 'pay', to: 'bus', type: 'error', label: 'T3 FAILED: Thẻ hết hạn mức!' },
        { from: 'bus', to: 'orch', type: 'error', label: 'Pivot thất bại → Kích hoạt Bù trừ!' },
        { from: 'orch', to: 'state', type: 'event', label: 'Log: STATE = COMPENSATING' },
      ],
      metrics: { 'Nhóm bước': 'Compensatable → Pivot → Retriable', 'Quyết định': 'Pivot lỗi → Chạy bù trừ ngược' },
    },
    {
      title: 'Chạy chuỗi Bù trừ ngược LIFO (`C2 → C1`): Idempotent & Retry tới khi thành công!',
      shortTitle: 'Bù trừ C2→C1',
      phase: 'solution',
      body: 'Vì không thể "xóa lịch sử" bằng SQL Rollback, Orchestrator phát lệnh bù trừ theo đúng thứ tự ngược (**LIFO**): gọi **`C2: CancelHotel`** (nhả phòng) rồi **`C1: CancelFlight`** (nhả ghế máy bay). Hai yêu cầu sống còn cho `C1, C2`: phải **Idempotent** (gọi hủy 3 lần vẫn chỉ hủy đúng 1 lần) và được **Retry bền bỉ** cho tới khi xong 100%, đưa cả 3 DB về trạng thái nhất quán cuối cùng (**Eventual Consistency**)!',
      callouts: [
        {
          kind: 'good',
          title: 'Bù trừ KHÔNG phải xóa dòng DB!',
          text: 'Compensating Transaction là tạo nghiệp vụ đối ứng mới (đổi trạng thái `PENDING → CANCELLED`, hoặc tạo giao dịch `REFUND +500k` đối ứng `DEBIT -500k`) để giữ trọn vẹn dấu vết kiểm toán (Audit Trail)!',
        },
      ],
      visibleNodes: ['orch', 'state', 'bus', 'flight', 'hotel'],
      highlight: ['bus', 'hotel', 'flight'],
      packets: [
        { from: 'orch', to: 'bus', type: 'event', label: 'C2: CancelHotel (Idempotent)' },
        { from: 'bus', to: 'hotel', type: 'response', label: 'Hotel đã nhả phòng → OK!' },
        { from: 'orch', to: 'bus', type: 'event', label: 'C1: CancelFlight (Idempotent)' },
        { from: 'bus', to: 'flight', type: 'response', label: 'Flight đã nhả ghế → Saga ABORTED sạch!' },
      ],
      metrics: { 'Thứ tự bù trừ': 'LIFO (C2 trước, C1 sau)', 'Nhất quán': 'Eventual Consistency (BASE)' },
    },
    {
      title: 'Khóa ngữ nghĩa (Semantic Lock): Hóa giải nhược điểm thiếu Cô lập (Isolation) của Saga!',
      shortTitle: 'Semantic Lock',
      phase: 'solution',
      body: 'Khác ACID, Saga chỉ đạt **ACD** (thiếu chữ **I — Isolation**): vì `T1` đã commit vào `Flight DB` ngay khi giữ vé, nên trong lúc `T3` đang quẹt thẻ, một tiến trình khác có thể nhìn thấy dữ liệu đang chạy dở! Giải pháp là **Semantic Lock**: `T1` và `T2` chỉ lưu trạng thái tạm **`PENDING`** (chưa xuất vé, chưa gửi email chúc mừng). Chỉ sau khi `T3` thành công mới chuyển sang **`CONFIRMED`**!',
      callouts: [
        {
          kind: 'changed',
          title: 'Chặn đứng lỗi "Gửi email xác nhận rồi mới báo lỗi thẻ!"',
          text: 'Luôn xếp các hành động không thể thu hồi (gửi email chúc mừng, xuất vé không hoàn hủy) nằm **SAU Pivot Transaction** — tuyệt đối không đặt ở bước 1!',
        },
      ],
      visibleNodes: ['orch', 'flight', 'hotel', 'pay'],
      highlight: ['flight', 'hotel'],
      packets: [
        { from: 'orch', to: 'flight', type: 'event', label: 'T1 lưu status=PENDING (Semantic Lock)' },
        { from: 'orch', to: 'hotel', type: 'event', label: 'T2 lưu status=PENDING (Chưa báo khách)' },
        { from: 'orch', to: 'pay', type: 'response', label: 'Chỉ CONFIRMED khi T3 thành công!' },
      ],
      metrics: { 'Tính chất Saga': 'A-C-D (Thiếu Isolation)', 'Biện pháp': 'Semantic Lock (PENDING → CONFIRMED)' },
    },
    {
      title: 'Chọn đúng mô hình điều phối: Saga Choreography vs Saga Orchestration!',
      shortTitle: '2 kiểu Saga',
      phase: 'solution',
      body: '**Choreography (Tự nhảy theo nhạc)**: Không có trung tâm — `Flight` xong tự bắn Event `FlightReserved`, `Hotel` nghe thấy tự giữ phòng rồi bắn tiếp. Gọn nhẹ khi chỉ có **2–3 bước**, nhưng lên 6–9 bước sẽ biến thành "mạng nhện sự kiện" cực kỳ khó debug! **Orchestration (Có Nhạc trưởng)**: Dùng 1 **Orchestrator** (như **Temporal** hoặc **AWS Step Functions**) cầm bản đồ toàn bộ quy trình — nhìn 1 chỗ biết ngay đơn `#77` đang kẹt ở đâu!',
      visibleNodes: ['orch', 'state', 'bus', 'flight', 'hotel', 'pay'],
      highlight: ['orch', 'state'],
      packets: [
        { from: 'orch', to: 'bus', type: 'event', label: 'Orchestrator: Nhìn 1 State Machine rõ hết!' },
        { from: 'bus', to: 'flight', type: 'request', label: 'Step 1' },
        { from: 'bus', to: 'hotel', type: 'request', label: 'Step 2' },
        { from: 'bus', to: 'pay', type: 'request', label: 'Step 3' },
      ],
      metrics: { '2–3 bước đơn giản': 'Choreography (Event-driven)', '≥ 4 bước phức tạp': 'Orchestration (Temporal / Step Fn)' },
    },
    {
      title: 'Tổng kết Module 8: Trọn bộ tư duy Thiết kế Hệ Phân Tán hiện đại!',
      shortTitle: 'Hoàn tất M8',
      phase: 'recap',
      body: 'Chúc mừng bạn đã hoàn thiện những mảnh ghép kiến trúc sâu nhất của Backend phân tán: **Service Discovery** giúp hàng trăm container tự tìm thấy nhau → **Circuit Breaker** chặn lỗi dây chuyền → **Queue & Kafka Outbox** truyền tin bền bỉ 100% → **Saga Pattern** bảo toàn nhất quán dữ liệu xuyên nhiều Microservices mà không cần khóa DB!',
      visibleNodes: ['dns', 'orch', 'state', 'bus', 'flight', 'hotel', 'pay'],
      highlight: ['dns', 'orch', 'state', 'bus'],
      packets: [
        { from: 'orch', to: 'dns', type: 'dns', label: 'Discovery OK' },
        { from: 'orch', to: 'state', type: 'response', label: 'Durable State Log' },
        { from: 'orch', to: 'bus', type: 'response', label: 'Saga Completed / Compensated!' },
      ],
      metrics: { 'Bộ khung hoàn chỉnh': 'Discovery + Outbox + Saga', 'Công cụ thực chiến': 'K8s DNS · Temporal · Step Functions' },
    },
  ],
  theory: {
    intro:
      'Khi hệ thống tách từ một ứng dụng nguyên khối (Monolith) sang hàng chục Microservices chạy trong Container, hai bài toán hóc búa nhất lập tức xuất hiện: **(1) Service Discovery** — làm sao các dịch vụ tìm thấy IP của nhau khi container bật/tắt liên tục? và **(2) Saga Pattern** — làm sao đảm bảo tính nhất quán dữ liệu xuyên qua 3–5 Database độc lập mà không dùng khóa phân tán làm sập hiệu năng?',
    beginnerAnalogy: {
      headline: 'Service Discovery giống "Tổng đài danh bạ nội bộ tự cập nhật", còn Saga Pattern giống "Công ty du lịch đặt combo Phú Quốc biết cách gọi hủy từng dịch vụ nếu bạn quẹt thẻ thất bại"!',
      story:
        '- **Service Discovery**: Nhân viên trong tập đoàn lớn đổi bàn làm việc và tuyển thêm người mỗi giờ. Thay vì ghi cứng số máy bàn (`10.244.1.8`) lên tường, bạn chỉ cần gọi tổng đài nội bộ hỏi *"Nối máy tới phòng Đặt vé máy bay (`flight-svc`)"* — tổng đài luôn biết chính xác ai đang ngồi bàn nào và còn tỉnh táo trực điện thoại (**Health Check / Readiness Probe**)!\n- **Saga Pattern (Đặt combo du lịch Phú Quốc)**:\n  - Bạn nhờ cô điều phối viên (**Saga Orchestrator**) cầm cuốn sổ ghi chép tiến độ (**Saga State Log**) đặt trọn gói: (1) Giữ vé Vietnam Airlines → (2) Giữ phòng Vinpearl → (3) Quẹt thẻ tín dụng.\n  - Vietnam Airlines và Vinpearl là 2 công ty hoàn toàn tách biệt (2 Database độc lập) — không thể đóng băng toàn bộ hãng bay chờ bạn quẹt thẻ xong mới bán cho khách khác!\n  - Bước 1 cô điều phối ghi trạng thái vé là **"Đang giữ chỗ tạm"** (**Semantic Lock — `PENDING`**), Bước 2 ghi phòng là **"Đang giữ phòng tạm"**. Tới Bước 3 (**Pivot Transaction**) quẹt thẻ thì **thẻ hết hạn mức**!\n  - Lúc này không thể dùng cỗ máy thời gian xóa quá khứ như `SQL ROLLBACK` — cô điều phối lập tức mở sổ chạy **Giao dịch bù trừ ngược (`LIFO`)**: gọi Vinpearl **hủy mã phòng (`C2`)**, gọi Vietnam Airlines **hủy mã vé (`C1`)**, ghi sổ đã hủy xong và báo khách đặt tour thất bại mà không ai bị treo ghế hay mất oan tiền!',
      mapping: [
        { realLife: 'Tổng đài nội bộ tự cập nhật số bàn nhân viên đang trực', techConcept: 'Service Discovery (K8s CoreDNS / Consul)', meaning: 'Ánh xạ tên dịch vụ logic (`flight-svc`) sang danh sách IP động đang vượt qua Health Check.' },
        { realLife: 'Cô điều phối cầm danh sách ra lệnh từng bước đặt combo', techConcept: 'Saga Orchestrator (Temporal / Step Functions)', meaning: 'Quản lý tập trung State Machine, phát lệnh thuận và điều phối bù trừ khi lỗi.' },
        { realLife: 'Cuốn sổ ghi từng bước đã làm để đổi ca vẫn biết làm tiếp', techConcept: 'Saga Execution Log (`saga_state` DB)', meaning: 'Lưu tiến độ bền bỉ giúp Orchestrator crash vẫn khôi phục (Resume) đúng bước đang dở.' },
        { realLife: 'Ghi trạng thái "Đang giữ chỗ tạm" trước khi thanh toán xong', techConcept: 'Semantic Lock (`PENDING → CONFIRMED`)', meaning: 'Khắc phục việc Saga thiếu tính cô lập (Isolation), tránh để người khác thấy đơn chưa chốt.' },
        { realLife: 'Gọi điện hủy phòng & hủy vé đã giữ ở các bước trước', techConcept: 'Idempotent Compensating Transaction', meaning: 'Nghiệp vụ đối ứng hoàn tác kết quả Local Transaction, chịu được Retry lặp lại an toàn.' },
      ],
    },
    sections: [
      {
        heading: '1. Service Discovery: Client-Side vs Server-Side & Cạm bẫy gRPC trên Kubernetes',
        paragraphs: [
          'Mọi hệ thống Service Discovery đều xoay quanh một **Service Registry** (danh bạ lưu `tên dịch vụ → danh sách IP:Port đang khỏe` được cập nhật qua Heartbeat hoặc Health Check). Điểm khác nhau nằm ở chỗ **AI** là người tra danh bạ và chọn IP đích để gửi request:',
          'Một lưu ý cấp Senior trên Kubernetes: mặc định `Kubernetes Service` dùng `kube-proxy` cân bằng tải ở **tầng L4 (TCP)** — tức là nó chỉ chọn 1 Pod đích tại thời điểm **mở kết nối TCP đầu tiên**.',
          'Với HTTP/1.1 thì ổn, nhưng với **gRPC (chạy HTTP/2 giữ 1 kết nối TCP dài duy nhất)**, toàn bộ 10.000 request/giây sau đó sẽ dồn hết vào **DUY NHẤT 1 Pod** dù Service Discovery trả về 5 Pod! Cách xử lý chuẩn là dùng **Headless Service (`clusterIP: None`) + Client-side L7 Load Balancing** hoặc cài **Service Mesh (Envoy / Istio / Linkerd)** để chia tải ở từng request HTTP/2.',
        ],
        table: {
          headers: ['Tiêu chí', 'Client-Side Discovery', 'Server-Side Discovery (Chuẩn Cloud-Native)'],
          rows: [
            ['Cách hoạt động', 'Client tự gọi Registry (Eureka/Consul) lấy danh sách IP rồi **tự chạy thuật toán Load Balancing** chọn 1 IP', 'Client chỉ gọi tên DNS nội bộ (`http://flight-svc:8080`) tới Router/LB của nền tảng; nền tảng tự tra Registry và định tuyến'],
            ['Ưu điểm', 'Bớt 1 hop mạng trung gian; ứng dụng tự tùy biến thuật toán cân bằng tải nâng cao', 'Code ứng dụng **hoàn toàn sạch & độc lập ngôn ngữ** (Go, Node, Java, Python gọi 1 URL chuẩn duy nhất!)'],
            ['Nhược điểm', 'Phải cài & bảo trì thư viện Discovery + LB vào MỌI ngôn ngữ lập trình trong công ty', 'Phụ thuộc hạ tầng nền tảng (K8s, Docker Network, AWS ALB / Cloud Map)'],
            ['Đại diện thực tế', 'Netflix Eureka + Spring Cloud LB, Consul SDK, gRPC client-side LB', '**Kubernetes Service + CoreDNS + kube-proxy**, Docker Compose Embedded DNS (`127.0.0.11`), Envoy Service Mesh'],
          ],
        },
      },
      {
        heading: '2. Vì sao ACID & Two-Phase Commit (2PC) thất bại trong Microservices?',
        paragraphs: [
          'Trong ứng dụng Monolith dùng chung 1 cơ sở dữ liệu PostgreSQL, câu lệnh `BEGIN ... UPDATE flights ... INSERT hotels ... INSERT payments ... COMMIT` đảm bảo đủ 4 tính chất **ACID** (Atomicity, Consistency, Isolation, Durability) hoàn hảo. Nhưng trong Microservices theo nguyên tắc **Database-per-Service**, mỗi dịch vụ sở hữu một DB riêng biệt (thậm chí khác loại: PostgreSQL + MongoDB + API ngân hàng bên ngoài).',
          'Trước đây người ta từng thử dùng giao thức phân tán **Two-Phase Commit (2PC / XA Transaction)**: Pha 1 (Prepare) Coordinator yêu cầu tất cả các DB khóa chặt dòng dữ liệu và hứa sẵn sàng commit; Pha 2 (Commit) Coordinator ra lệnh chốt đồng loạt.',
          'Tuy nhiên 2PC thất bại nặng nề trên web quy mô lớn vì 3 lý do chí mạng: **(1) Blocking Lock kéo dài** xuyên qua mạng khiến thông lượng tụt thê thảm và dễ Deadlock; **(2) Single Point of Failure**: nếu Coordinator sập sau Pha 1, tất cả DB bị kẹt khóa vô thời hạn; **(3) Không tương thích** với NoSQL, Kafka và các API thanh toán/hàng không bên thứ 3!',
        ],
      },
      {
        heading: '3. Phân loại 3 nhóm bước trong Saga (Chris Richardson) & Semantic Lock',
        paragraphs: [
          'Để thiết kế một Saga không bao giờ kẹt vào tình huống "không thể hoàn tác" (VD: đã gửi email chúc mừng hoặc đã xuất vé không hoàn hủy mà thẻ lại lỗi!), Chris Richardson chia mọi bước trong một Saga thành đúng **3 nhóm xếp theo thứ tự bắt buộc**:',
          '**(1) Compensatable Transactions (Bước có thể bù trừ)**: Nằm đầu quy trình, có thể hoàn tác dễ dàng bằng nghiệp vụ đối ứng — VD: `Giữ ghế máy bay (PENDING)`, `Giữ phòng khách sạn (PENDING)`, `Khóa mã giảm giá (LOCKED)`. Dùng **Semantic Lock** (trạng thái `PENDING`) để khắc phục việc Saga chỉ đạt **ACD** mà thiếu **Isolation**!',
          '**(2) Pivot Transaction (Điểm bản lề không quay đầu)**: Nằm chính giữa — nếu bước này thành công thì cả Saga bắt buộc phải đi tới đích; nếu nó thất bại thì chạy ngược bù trừ toàn bộ các bước nhóm (1). Ví dụ điển hình: **Trừ tiền thẻ / ví thanh toán**.',
          '**(3) Retriable Transactions (Bước chắc chắn thành công qua Retry)**: Nằm sau Pivot, không cần bù trừ mà được thiết kế để thử lại bền bỉ cho tới khi hoàn tất 100% — VD: đổi trạng thái vé & phòng từ `PENDING → CONFIRMED`, cộng điểm thưởng và gửi email vé điện tử.',
        ],
        code: {
          language: 'text',
          caption: 'Kiến trúc 3 tầng bước Saga (Compensatable -> Pivot -> Retriable) và đường đi khi lỗi ở Pivot',
          content: `                   [1. COMPENSATABLE]             [2. PIVOT]          [3. RETRIABLE]
                (Semantic Lock: PENDING)       (Diem quyet dinh)    (Retry toi khi xong!)
               +------------------------+     +-----------------+   +--------------------+
Luồng thuận:   | T1: HoldFlight(PEND)   | --> | T3: ChargeCard  | ->| T4: ConfirmFlight  |
  (Happy)      | T2: HoldHotel(PEND)    |     | (Idempotent!)   |   | T5: ConfirmHotel   |
               +------------------------+     +-----------------+   | T6: SendTicketMail |
                          ^                           |             +--------------------+
                          | (Neu T3 THAT BAI!)        |
                          +--- C1: CancelFlight <-----+
                               C2: CancelHotel (Chay nguoc LIFO, Idempotent + Retry ben bi!)`,
        },
      },
      {
        heading: '4. So sánh Saga Choreography vs Saga Orchestration — Chọn sao cho chuẩn?',
        paragraphs: [
          'Có 2 phong cách triển khai Saga. Chọn sai sẽ khiến dự án hoặc rơi vào "mạng nhện sự kiện" không ai hiểu nổi, hoặc tạo ra một Orchestrator cồng kềnh ôm đồm hết logic nghiệp vụ:',
        ],
        table: {
          headers: ['Tiêu chí', 'Saga Choreography (Không nhạc trưởng)', 'Saga Orchestration (Có Orchestrator)'],
          rows: [
            ['Cách điều phối', 'Mỗi dịch vụ tự nghe Event trên Kafka/RabbitMQ, làm việc của mình rồi tự phát Event kích hoạt bước tiếp theo', 'Một **Saga Orchestrator** trung tâm gửi Command yêu cầu từng dịch vụ làm việc và nhận phản hồi để quyết định bước tiếp'],
            ['Khả năng quan sát & Debug', 'Kém khi quy trình lớn: luồng nghiệp vụ bị xé lẻ rải rác ở 6–9 repository khác nhau, dễ sinh vòng lặp sự kiện', '**Xuất sắc**: nhìn vào 1 State Machine duy nhất thấy ngay Tour `#77` đang dừng ở bước nào và lịch sử lỗi ra sao'],
            ['Độ ghép nối (Coupling)', 'Các service không phụ thuộc Orchestrator, nhưng phải biết tên Event của nhau', 'Orchestrator biết quy trình tổng thể, còn các dịch vụ con hoàn toàn sạch sẽ và độc lập không hề biết nhau'],
            ['Cạm bẫy cần tránh', 'Biến thành "Distributed Spaghetti" khi số bước `≥ 4` hoặc có nhiều nhánh rẽ điều kiện', 'Biến Orchestrator thành "God Service" ôm luôn logic tính giá/tồn kho (chỉ được để nó điều phối trạng thái!)'],
            ['Khi nào nên chọn & Công cụ', 'Luồng siêu gọn **2–3 bước** ít thay đổi (Kafka, RabbitMQ, AWS EventBridge)', 'Luồng thương mại/tài chính **≥ 4 bước** có rẽ nhánh và bù trừ (**Temporal.io**, AWS Step Functions, Camunda)'],
          ],
        },
      },
      {
        heading: '5. Làm sao Saga Orchestrator chịu được mất điện & không bị treo (Stuck Saga)?',
        paragraphs: [
          'Câu hỏi phỏng vấn phân loại Senior ngay lập tức: *"Nếu Orchestrator vừa chạy xong lệnh bù trừ `C2: CancelHotel` thì máy chủ Orchestrator sập nguồn trước khi kịp gọi `C1: CancelFlight`, chiếc vé máy bay bị treo mãi mãi sao?"*',
          'Câu trả lời nằm ở **Durable Execution (Thực thi bền bỉ)**: mọi bước chuyển trạng thái (`STARTED → FLIGHT_HELD → HOTEL_HELD → PAYMENT_FAILED → COMPENSATING_HOTEL → COMPENSATED_HOTEL → ...`) đều được ghi bền bỉ xuống bảng `saga_instances` (cùng cơ chế Outbox hoặc nền tảng chuyên dụng như **Temporal.io** lưu Event History).',
          'Khi Orchestrator khởi động lại, nó đọc lại nhật ký, thấy bước `C1` chưa hoàn tất nên lập tức tiếp tục gửi lệnh `C1` (an toàn 100% nhờ `C1` là Idempotent!). Đồng thời, MỌI bước đều gắn **Step Timeout**: nếu quá 3 phút không thấy `Payment` trả lời, Orchestrator chủ động gọi API hỏi lại trạng thái thật (**Active Reconciliation**) để không bao giờ để tồn tại các phiên Saga treo lơ lửng (**Stuck Saga**)!',
        ],
        code: {
          language: 'typescript',
          caption: 'sagaOrchestrator.ts — Khung Orchestrator gọn sạch với bù trừ ngược LIFO & ghi log bền bỉ',
          content: `interface SagaStep {
  name: string;
  execute: (ctx: { sagaId: string }) => Promise<void>;
  compensate?: (ctx: { sagaId: string }) => Promise<void>; // Bat buoc Idempotent!
}

async function runBookingSaga(sagaId: string, steps: SagaStep[]) {
  const completed: SagaStep[] = [];
  for (const step of steps) {
    try {
      await persistSagaState(sagaId, 'RUNNING_' + step.name);
      await step.execute({ sagaId }); // Truyen sagaId lam Idempotency-Key!
      completed.push(step);
    } catch (err) {
      await persistSagaState(sagaId, 'COMPENSATING');
      // Chay bu tru nguoc thu tu LIFO va Retry ben bi toi khi thanh cong
      while (completed.length > 0) {
        const prev = completed.pop()!;
        if (prev.compensate) {
          await retryWithBackoff(() => prev.compensate!({ sagaId }));
        }
      }
      await persistSagaState(sagaId, 'ABORTED');
      throw err;
    }
  }
  await persistSagaState(sagaId, 'COMPLETED');
}`,
        },
      },
      {
        heading: '6. Thực hành từng bước: Thiết kế State Machine & Ma trận Bù trừ cho luồng 4 bước',
        paragraphs: [
          'Trước khi viết một dòng code cho quy trình đặt hàng đa dịch vụ, cả đội cần chốt chung một bản **State Machine & Ma trận Bù trừ**. Tài liệu này trả lời dứt khoát 1 câu hỏi sống còn: *"Nếu quy trình gãy ở đúng bước X, hệ thống phải hoàn tác cái gì, thử lại bao nhiêu lần và báo gì cho khách?"*',
          '**Bước 1 — Chốt luồng thuận 4 bước & đánh dấu Pivot:** Ta mô hình hóa đơn thương mại điện tử gồm: **T1** Tạo đơn `PENDING` (`Order`) → **T2** Giữ tồn kho `RESERVED` (`Inventory`) → **T3** Trừ tiền `PAID` (`Payment` — **Điểm bản lề Pivot**) → **T4** Tạo vận đơn `SHIPPING` (`Shipping` — **Bước Retriable**).',
          '**Bước 2 — Quy định đường quay đầu cho các bước trước Pivot:** Lỗi ở **Bước 1** chưa giữ tài nguyên nào nên chỉ đóng đơn `FAILED`. Lỗi ở **Bước 2** (hết hàng) chỉ cần chạy bù trừ **C1** hủy đơn. Lỗi ở **Bước 3 (Pivot — thẻ từ chối)** bắt buộc chạy ngược **LIFO**: nhả kho **C2** trước rồi mới hủy đơn **C1**.',
          '**Bước 3 — Xử lý đặc biệt khi lỗi ở Bước 4 (Sau Pivot):** Lúc này khách **đã bị trừ tiền thật (`PAID`)**! Nếu API hãng vận chuyển lỗi `503`, tuyệt đối **KHÔNG vội hủy đơn hay hoàn tiền ngay**. Hệ thống giữ trạng thái `PAID_SHIPPING_RETRY`, chạy **Retry Exponential Backoff** bền bỉ tới khi tạo được vận đơn hoặc chạm ngưỡng SLA mới chuyển CSKH.',
          '**Bước 4 — Gắn Retry Policy, Idempotency & Thông báo khách:** Mọi lệnh thuận và bù trừ đều dùng khóa `{orderId}:{stepName}` để retry an toàn tuyệt đối. Mỗi trạng thái cuối phải gắn sẵn thông báo trung thực cho khách, tránh câu *"Lỗi hệ thống"* chung chung gây hoang mang khi tiền đã bị trừ.',
        ],
        table: {
          headers: ['Bước lỗi (Step)', 'Hành động thuận & Kịch bản lỗi', 'Hành động bù trừ (Rollback LIFO)', 'Chính sách Retry & SLA', 'Thông báo cuối cho khách'],
          rows: [
            [
              '**Bước 1: Tạo đơn** (`Order → PENDING`)',
              'Forward: `CreateOrder(PENDING)` · Lỗi: Sai địa chỉ, mã giảm giá hết hạn, DB timeout',
              '**Không cần bù trừ** (chưa giữ kho hay trừ tiền); đánh dấu `FAILED` nếu đã ghi nháp',
              'Lỗi `400/422`: không retry. Lỗi DB tạm thời: retry tối đa 2 lần (Backoff)',
              '*"Không thể tạo đơn (mã giảm giá đã hết hạn). Bạn chưa bị trừ tiền, vui lòng kiểm tra lại giỏ hàng."*',
            ],
            [
              '**Bước 2: Giữ kho** (`Inventory → RESERVED`)',
              'Forward: `ReserveStock(orderId)` · Lỗi: Hết tồn kho (`OUT_OF_STOCK`) hoặc Inventory `503`',
              'Chạy **C1**: `CancelOrder(orderId)` chuyển đơn `PENDING → CANCELLED` (Idempotent)',
              'Lỗi `OUT_OF_STOCK`: không retry, hủy ngay. Lỗi `503`: retry 3 lần trong 5s rồi chạy C1',
              '*"Rất tiếc sản phẩm vừa hết hàng trong kho. Đơn đã tự hủy và bạn chưa bị trừ tiền."*',
            ],
            [
              '**Bước 3: Trừ tiền** (`Payment → PAID` **[Pivot]**)',
              'Forward: `ChargeCard(orderId)` · Lỗi: Thẻ không đủ hạn mức, sai OTP, ngân hàng từ chối',
              'Chạy ngược **LIFO**: **C2** `ReleaseStock` (nhả kho `RESERVED → AVAILABLE`) → **C1** `CancelOrder` (`ABORTED`)',
              'Lỗi nghiệp vụ thẻ: không retry. **C2 & C1**: retry bền bỉ với Backoff + Alert Ops nếu kẹt > 15 phút',
              '*"Thanh toán chưa thành công (thẻ không đủ số dư). Vui lòng chọn phương thức thanh toán khác."*',
            ],
            [
              '**Bước 4: Vận đơn** (`Shipping → SHIPPING` **[Retriable]**)',
              'Forward: `CreateShipment(orderId)` · Lỗi: API đối tác vận chuyển `503`, timeout, sai mã bưu cục',
              '**KHÔNG tự rollback tiền ngay!** Chuyển `PAID_SHIPPING_RETRY`; chỉ `Refund → C2 → C1` khi CSKH/SLA chốt hủy',
              'Retry bền bỉ (1m → 5m → 30m → 2h, tối đa 24h) + tạo ticket Ops sau 30 phút lỗi liên tiếp',
              '*"Đơn hàng đã thanh toán thành công! Chúng tôi đang tạo mã vận đơn và sẽ gửi thông báo sớm nhất."*',
            ],
          ],
        },
        code: {
          language: 'text',
          caption: 'Biểu đồ State Machine 4 bước: Luồng thuận (Happy Path), Bù trừ LIFO và Retry sau Pivot',
          content: `[INIT]
  |
  v  T1: CreateOrder (Order Service)
[PENDING] ---------(Loi Step 1: Validation/Voucher)---------> [FAILED] (Khong can bu tru)
  |
  v  T2: ReserveStock (Inventory Service - Semantic Lock)
[RESERVED] --------(Loi Step 2: OUT_OF_STOCK)---------------> [C1: CancelOrder] -> [CANCELLED]
  |
  v  T3: ChargeCard (Payment Service)  <=== PIVOT TRANSACTION (Diem khong quay dau!)
  |
  +--(Loi Step 3: The tu choi)--> [COMPENSATING]
  |                                  |--> C2: ReleaseStock (Idempotent + Retry)
  |                                  +--> C1: CancelOrder  (Idempotent + Retry) -> [ABORTED]
  |
  v  (T3 Thanh cong: Khach DA BI TRU TIEN!)
[PAID]
  |
  v  T4: CreateShipment (Shipping Service - Retriable Step)
  |
  +--(Loi Step 4: Hang ship 503/Timeout)--> [PAID_SHIPPING_RETRY]
  |                                            |--(Retry 1m->5m->30m OK)--> [SHIPPING]
  |                                            +--(Qua SLA 24h / CSKH huy)-> [REFUNDING] -> C2 -> C1 -> [REFUNDED]
  v
[SHIPPING] --> [COMPLETED]`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa "Giao dịch Bù trừ bị lỗi hoặc mất mạng" (Compensating Transaction Failure)',
        scenario: '`Payment` thất bại nên Orchestrator gửi `C1: CancelFlight` sang `Flight Service`, nhưng đúng giây đó `Flight Service` đang restart deploy bản mới mất 15 giây!',
        impact: 'Nếu Orchestrator bỏ qua lỗi `C1`, ghế máy bay vẫn bị giữ chỗ mãi mãi (Phantom Reservation) gây mất doanh thu và lệch tồn kho!',
        mitigation: 'Mọi Compensating Transaction PHẢI được thiết kế **Idempotent** (theo `sagaId`) và chạy qua vòng lặp **Retry bền bỉ với Exponential Backoff** (hoặc Durable Workflow như Temporal) cho tới khi nhận `200 OK` — nếu quá ngưỡng thời gian (VD: 1 giờ) vẫn lỗi thì bắn PagerDuty Alert khẩn cấp kèm công cụ xử lý thủ công.',
      },
      {
        title: 'Lỗ hổng thiếu Cô lập (Dirty Read / Lost Update) khi 2 giao dịch chạm cùng dữ liệu',
        scenario: 'Tour `#77` vừa giữ ghế cuối cùng trên chuyến bay VN210 ở bước `T1` (`status = PENDING`), chưa kịp thanh toán. Đúng lúc đó tiến trình báo cáo doanh thu tính nhầm tiền vé đó vào doanh thu thật, hoặc khách thấy thông báo "Đã giữ vé" rồi ngỡ ngàng khi bước 3 thẻ lỗi!',
        impact: 'Sai lệch số liệu tài chính tạm thời và trải nghiệm khách hàng gây hoang mang.',
        mitigation: 'Áp dụng chặt chẽ **Semantic Lock** (`PENDING` → chỉ đổi thành `CONFIRMED` sau Pivot), kết hợp **Commutative Updates** (cộng/trừ số dư thay vì ghi đè tuyệt đối) và lọc loại trừ trạng thái `PENDING` trong các báo cáo tài chính.',
      },
      {
        title: 'Lệch tải gRPC trên Kubernetes Service (1 Pod 100% CPU, 4 Pod còn lại 0%)',
        scenario: 'Team chuyển giao tiếp `Orchestrator → Flight Service` từ REST sang gRPC (HTTP/2) trên Kubernetes Service mặc định (`ClusterIP` + `kube-proxy`), sau đó scale `flight-svc` lên 5 Pod.',
        impact: 'Toàn bộ traffic gRPC dồn 100% vào đúng 1 Pod duy nhất gây quá tải chậm rì vì `kube-proxy` chỉ cân bằng tải ở tầng L4 TCP lúc mở kết nối đầu tiên!',
        mitigation: 'Dùng **Kubernetes Headless Service (`clusterIP: None`)** trả về toàn bộ danh sách IP các Pod để gRPC client chạy **Client-side L7 Round-Robin**, hoặc triển khai **Service Mesh (Envoy/Istio/Linkerd)** cân bằng tải ở tầng L7 cho từng HTTP/2 stream.',
      },
      {
        title: 'Saga bị treo vĩnh viễn (Stuck Saga) do mất sự kiện phản hồi từ đối tác',
        scenario: 'Orchestrator gửi lệnh trừ tiền sang cổng thanh toán đối tác rồi chờ Webhook báo về, nhưng Webhook bị Firewall chặn hoặc rớt mạng mất tích!',
        impact: 'Đơn `#77` nằm kẹt ở trạng thái `WAITING_PAYMENT` suốt 2 ngày: khách không biết đã mất tiền chưa, còn vé máy bay và phòng khách sạn bị khóa cứng!',
        mitigation: 'Gắn **Step Timeout** (VD: 5 phút) cho mọi bước bất đồng bộ: hết thời gian chờ, Orchestrator tự động gọi API **Active Reconciliation (`GET /payments/{sagaId}`)** hỏi lại trạng thái thật từ cổng thanh toán trước khi quyết định đi tiếp hay bù trừ!',
      },
      {
        title: 'Tự động hủy đơn & hoàn tiền vội vàng khi bước sau Pivot (Tạo vận đơn) chỉ lỗi mạng 10 giây',
        scenario: 'Khách vừa thanh toán thành công 2.000.000đ ở Bước 3 (Pivot). Sang Bước 4, API đối tác giao hàng bị lỗi `503` đúng 10 giây nhưng lập trình viên lại gắn hàm bù trừ `Refund` tự động cho cả Bước 4!',
        impact: 'Hệ thống lập tức hủy đơn và hoàn tiền gây mất doanh thu oan, tốn phí giao dịch ngân hàng và làm khách hàng bực bội vì phải đặt lại từ đầu.',
        mitigation: 'Mọi bước nằm **sau Pivot** (như tạo vận đơn, gửi email, cộng điểm) phải thuộc nhóm **Retriable**: giữ trạng thái `PAID_SHIPPING_RETRY` và chạy retry bền bỉ với Backoff; chỉ leo thang CSKH/hoàn tiền khi vượt ngưỡng SLA nghiệp vụ!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xử lý giao dịch xuyên 3 Microservices độc lập',
        junior: 'Cố tìm thư viện bật **Two-Phase Commit (2PC / XA)** xuyên 3 PostgreSQL server để code "giống hệt `BEGIN/COMMIT` thời Monolith"!',
        senior: 'Hiểu rõ 2PC phá hủy khả năng mở rộng và bất lực với đối tác ngoài → chủ động thiết kế **Saga Orchestration + Semantic Lock + Pivot Transaction + Idempotent Compensations**.',
      },
      {
        topic: 'Sắp xếp thứ tự các bước trong một quy trình Saga',
        junior: 'Đặt bước **Gửi email "Chúc mừng đặt tour thành công"** hoặc **Xuất vé máy bay không hoàn hủy** nằm ngay ở Bước 1 trước khi quẹt thẻ!',
        senior: 'Tuân thủ tuyệt đối trật tự 3 tầng: **(1) Compensatable** (giữ chỗ tạm `PENDING`) → **(2) Pivot** (trừ tiền thẻ) → **(3) Retriable** (chốt `CONFIRMED` & gửi email vé điện tử).',
      },
      {
        topic: 'Cấu hình Service Discovery trên Kubernetes',
        junior: 'Chỉ tạo Kubernetes `Deployment` + `Service`, quên không khai báo **`Readiness Probe`** và `PreStop Hook`.',
        senior: 'Luôn cấu hình đúng **`Readiness Probe`** (chỉ định tuyến vào pod đã kết nối DB xong sẵn sàng phục vụ) kèm **Graceful Shutdown (`preStop` sleep vài giây)** để tránh rớt request `502/503` mỗi lần deploy Rolling Update!',
      },
      {
        topic: 'Chọn Choreography hay Orchestration cho luồng đặt hàng 7 bước',
        junior: 'Dùng Choreography bắn sự kiện vòng quanh giữa 7 service vì nghe nói "không có trung tâm mới là Microservices chuẩn" — 3 tháng sau không ai dám sửa luồng vì sợ vòng lặp vô hạn!',
        senior: 'Dùng **Choreography** cho luồng 2–3 bước đơn giản, và dứt khoát dùng **Saga Orchestration (Temporal / Step Functions)** cho mọi luồng nghiệp vụ dài `≥ 4` bước có bù trừ phức tạp.',
      },
    ],
    myths: [
      {
        myth: 'Compensating Transaction (Giao dịch bù trừ) nghĩa là chạy lệnh `DELETE` xóa sạch bản ghi cũ trong Database giống `SQL ROLLBACK`.',
        truth:
          'SAI! Trong hệ phân tán (đặc biệt tài chính & thương mại), bạn **tuyệt đối không xóa dấu vết lịch sử**. Bù trừ là ghi thêm một **hành động nghiệp vụ đối ứng** (chuyển trạng thái `PENDING → CANCELLED` hoặc tạo bản ghi `REFUND +500k` đối ứng `DEBIT -500k`) để bảo toàn 100% Audit Trail phục vụ kiểm toán và CSKH.',
      },
      {
        myth: 'Đã dùng Kubernetes Service + CoreDNS thì không cần quan tâm bất cứ vấn đề gì về Service Discovery nữa.',
        truth:
          'Kubernetes tự động hóa phần đăng ký IP, nhưng kỹ sư vẫn phải nắm rõ 3 điểm sống còn: (1) thiếu `Readiness Probe` sẽ đẩy traffic vào pod chưa khởi động xong; (2) `kube-proxy` L4 không chia tải được từng request của kết nối gRPC HTTP/2 dài; (3) DNS cache ở client/JVM có thể giữ IP cũ nếu không chỉnh TTL hợp lý.',
      },
      {
        myth: 'Saga Orchestrator là một "Single Point of Failure" (điểm chết đơn lẻ) nên kém tin cậy hơn Choreography.',
        truth:
          'Orchestrator hiện đại (như **Temporal** hay cụm Stateless Orchestrator đọc chung DB/Event Log có Replication) chạy **đa bản sao (High Availability)** hoàn toàn không có điểm chết đơn lẻ! Ngay cả khi 1 node Orchestrator mất điện, node khác đọc `Saga State Log` và tiếp tục chạy mượt mà.',
      },
      {
        myth: 'Saga Pattern đảm bảo đủ cả 4 tính chất ACID giống hệt giao dịch SQL trong 1 Database.',
        truth:
          'Saga chỉ đảm bảo **ACD** (Atomicity về mặt nghiệp vụ nhờ bù trừ, Consistency cuối cùng, Durability ở từng DB cục bộ) — nó **KHÔNG có chữ I (Isolation)** tự động! Kỹ sư bắt buộc phải tự xây lớp bảo vệ cô lập như **Semantic Lock (`PENDING`)** và **Idempotency**.',
      },
    ],
    references: [
      { label: 'Microservices.io — Pattern: Saga (Choreography, Orchestration & Countermeasures)', url: 'https://microservices.io/patterns/data/saga.html' },
      { label: 'Kubernetes Official Docs — Service, Load Balancing, and DNS for Services and Pods', url: 'https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/' },
      { label: 'Temporal Engineering Blog — Compensating Actions & Durable Saga Execution', url: 'https://temporal.io/blog/compensating-actions-part-of-a-complete-breakfast-with-sagas' },
      { label: 'gRPC Official Blog — gRPC Load Balancing on Kubernetes without Tears', url: 'https://kubernetes.io/blog/2018/11/07/grpc-load-balancing-on-kubernetes-without-tears/' },
    ],
  },
  realWorld: [
    {
      app: 'Traveloka / Agoda / Booking.com (Đặt Combo Du Lịch)',
      tag: 'Saga Orchestration & Semantic Lock',
      title: 'Điều phối đặt Vé máy bay + Khách sạn + Thanh toán xuyên nhiều hệ thống đối tác toàn cầu',
      story:
        'Khi khách đặt combo bay + khách sạn trên Traveloka, hệ thống phải nói chuyện với hệ thống giữ chỗ hàng không toàn cầu (Amadeus/Vietnam Airlines), hệ thống phòng khách sạn và cổng thanh toán ngân hàng — hoàn toàn bất khả thi để dùng 1 ACID Transaction hay 2PC! Một **Saga Orchestrator** lưu bền bỉ từng trạng thái (`HOLD_FLIGHT_PENDING → HOLD_HOTEL_PENDING → CHARGE_PAYMENT → CONFIRM_ALL`). Nếu thẻ bị từ chối hoặc hãng bay báo hết chỗ ở giây cuối, Orchestrator tự động kích hoạt chuỗi bù trừ hoàn tiền ví và nhả phòng có thứ tự, kèm nhật ký chi tiết từng mili-giây cho CSKH đối soát.',
      takeaway: 'Saga Orchestration biến sự hỗn loạn của nhiều hệ thống đối tác rời rạc thành một quy trình kinh doanh nhất quán, minh bạch và dễ kiểm toán.',
    },
    {
      app: 'MoMo / GrabPay / Stripe (Chuyển tiền & Thanh toán đa dịch vụ)',
      tag: 'Temporal / Durable Saga + Reconciliation',
      title: 'Không bao giờ để khách "bị trừ tiền mà không nhận được dịch vụ" khi ngân hàng chập chờn',
      story:
        'Khi bạn thanh toán hóa đơn điện/nước hoặc mua vé xem phim trên ví điện tử, quy trình đi qua Ví (`Wallet`), Hệ thống khuyến mãi (`Voucher`) và Đối tác thu hộ (`Biller`). Nếu `Wallet` đã trừ tiền (Pivot) nhưng API của đối tác điện lực timeout không trả lời, hệ thống **không vội hoàn tiền ngay** (sợ đối tác thực tế đã gạch nợ rồi!) mà kích hoạt **Active Reconciliation** gọi API đối soát trạng thái giao dịch nhiều lần; chỉ khi chắc chắn đối tác chưa nhận đơn mới chạy giao dịch bù trừ `REFUND` Idempotent trả tiền về ví.',
      takeaway: 'Với tiền bạc, Timeout KHÔNG đồng nghĩa với Thất bại — luôn đối soát (Reconciliation) trạng thái thật trước khi chạy giao dịch bù trừ hoàn tiền!',
    },
    {
      app: 'Uber / Netflix (Service Discovery & Durable Workflow quy mô hàng nghìn Microservices)',
      tag: 'Cadence/Temporal & Service Mesh',
      title: 'Chạy hàng trăm triệu Saga mỗi ngày không kẹt và điều phối lưu lượng gRPC mượt mà qua Envoy',
      story:
        'Uber đã tự xây dựng nền tảng **Cadence** (tiền thân của **Temporal.io** ngày nay) chính để giải quyết bài toán điều phối các luồng nghiệp vụ dài ngày như đặt xe, thanh toán tài xế và hoàn tiền mà không bao giờ bị mất trạng thái khi máy chủ restart. Song song đó, để hàng nghìn Microservices giao tiếp gRPC ổn định giữa hàng chục nghìn container đổi IP liên tục, các tập đoàn công nghệ sử dụng **Service Discovery kết hợp Service Mesh (Envoy)** giúp cân bằng tải L7 chính xác tới từng request HTTP/2.',
      takeaway: 'Hạ tầng Service Discovery (L7) và Durable Workflow Engine (Temporal) là cặp bài trùng giúp hệ thống Microservices lớn vừa mở rộng mượt, vừa không bao giờ treo giao dịch.',
    },
  ],
  lab: {
    summary: 'Kết hợp trải nghiệm trực quan trên **Simulator Saga & Bù trừ** (góc trên bên phải) với 4 thí nghiệm dòng lệnh chạy ngay trên Windows PowerShell bằng Node.js: **Saga Orchestrator tự bù trừ LIFO**, **Idempotent Compensation khi Retry**, **Active Reconciliation chống Stuck Saga**, và **kiểm tra phân giải DNS nhiều IP (Service Discovery)**.',
    tools: ['Windows PowerShell', 'Node.js 18+', 'Simulator Saga & Bù trừ'],
    steps: [
      {
        title: 'Chạy mô phỏng Saga Orchestrator tự động chạy ngược chuỗi Bù trừ (`C2 → C1`)',
        instruction: 'Chạy lệnh Node.js sau trên PowerShell để thấy `T1 (Flight)` và `T2 (Hotel)` giữ chỗ ở trạng thái `PENDING` thành công, `T3 (Payment — Pivot)` lỗi hết tiền và Orchestrator lập tức chạy bù trừ ngược `C2 (CancelHotel)` → `C1 (CancelFlight)`.',
        command: 'node -e "const steps=[{n:\'Flight\',do:()=>console.log(\'T1 OK: Flight PENDING\'),undo:()=>console.log(\'C1 UNDO: CancelFlight -> CANCELLED\')},{n:\'Hotel\',do:()=>console.log(\'T2 OK: Hotel PENDING\'),undo:()=>console.log(\'C2 UNDO: CancelHotel -> CANCELLED\')},{n:\'Payment\',do:()=>{throw \'Card declined\'},undo:()=>console.log(\'UNDO Pay\')}];const done=[];try{for(const s of steps){s.do();done.push(s);}}catch(e){console.log(\'T3 FAIL (Pivot):\',e);while(done.length)done.pop().undo();}"',
        expectedOutput: 'T1 OK: Flight PENDING\nT2 OK: Hotel PENDING\nT3 FAIL (Pivot): Card declined\nC2 UNDO: CancelHotel -> CANCELLED\nC1 UNDO: CancelFlight -> CANCELLED',
        tip: 'Quan sát kỹ thứ tự hoàn tác luôn là **LIFO (Last-In, First-Out)**: hủy Hotel trước rồi mới hủy Flight!',
      },
      {
        title: 'Kiểm chứng Compensating Transaction có tính Idempotent khi phải Retry 3 lần',
        instruction: 'Giả lập Orchestrator phải gọi lại lệnh `CancelFlight` cho cùng `sagaId = "tour_77"` tới 3 lần vì mạng chập chờn — kiểm chứng hệ thống chỉ hoàn lại đúng 1 ghế duy nhất chứ không cộng dồn 3 ghế!',
        command: 'node -e "let seats=10;const cancelled=new Set();function cancelFlight(id){if(cancelled.has(id)){console.log(\'SKIP DUP:\',id,\'seats=\'+seats);return;}cancelled.add(id);seats++;console.log(\'CANCELLED:\',id,\'seats=\'+seats);}cancelFlight(\'tour_77\');cancelFlight(\'tour_77\');cancelFlight(\'tour_77\');"',
        expectedOutput: 'CANCELLED: tour_77 seats=11\nSKIP DUP: tour_77 seats=11\nSKIP DUP: tour_77 seats=11',
      },
      {
        title: 'Mô phỏng phục hồi từ Saga State Log khi Orchestrator bị crash giữa chừng',
        instruction: 'Giả lập Orchestrator đã ghi nhật ký xong `C2 (Hotel)` rồi mất điện; khi khởi động lại, nó đọc `sagaLog` thấy `Flight` vẫn còn `PENDING` nên chỉ chạy bù trừ đúng `C1` còn dang dở.',
        command: 'node -e "const log={sagaId:\'tour_77\',state:\'COMPENSATING\',flight:\'PENDING\',hotel:\'CANCELLED\'};console.log(\'Orchestrator khoi dong lai, doc log:\',JSON.stringify(log));if(log.flight===\'PENDING\'){log.flight=\'CANCELLED\';console.log(\'Chay tiep C1 -> CancelFlight OK!\');}log.state=\'ABORTED\';console.log(\'Trang thai cuoi:\',JSON.stringify(log));"',
        expectedOutput: 'Orchestrator khoi dong lai, doc log: {"sagaId":"tour_77","state":"COMPENSATING","flight":"PENDING","hotel":"CANCELLED"}\nChay tiep C1 -> CancelFlight OK!\nTrang thai cuoi: {"sagaId":"tour_77","state":"ABORTED","flight":"CANCELLED","hotel":"CANCELLED"}',
      },
      {
        title: 'Quan sát phân giải DNS trả về nhiều IP khỏe mạnh (nền tảng của Service Discovery)',
        instruction: 'Chạy hàm `dns.resolve4` của Node.js để thấy 1 tên miền logic phân giải ra danh sách nhiều IP backend — tương tự cách Kubernetes CoreDNS / Docker Embedded DNS (`127.0.0.11`) phân giải tên service như `flight-svc` thành danh sách IP các container đang khỏe.',
        command: 'node -e "require(\'dns\').resolve4(\'cloudflare.com\',(e,ips)=>console.log(\'Discovered IPs:\',ips))"',
        expectedOutput: "Discovered IPs: [ '104.16.132.229', '104.16.133.229' ]",
        tip: 'Trong Docker Compose hoặc Kubernetes, các container chung mạng nội bộ gọi thẳng nhau bằng tên service (VD: `http://flight-svc:8080`) mà không bao giờ ghi cứng IP!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong quy trình Đặt Tour Phú Quốc, bước **Gửi email "Chúc mừng bạn đã đặt tour thành công"** BẮT BUỘC phải đặt SAU bước Thanh toán (Pivot) thay vì đặt ngay sau bước Giữ vé?',
      'Nếu chính máy chủ chạy **Saga Orchestrator** bị sập nguồn ngay sau khi vừa hoàn tất `C2 (CancelHotel)` mà chưa kịp chạy `C1 (CancelFlight)`, cơ chế nào giúp hệ thống tự chạy tiếp `C1` khi Orchestrator khởi động lại?',
      'Nếu API trừ tiền ngân hàng ở bước `T3` bị **Timeout sau 10 giây** (không rõ tiền đã trừ hay chưa!), tại sao bạn TUYỆT ĐỐI không được vội vàng kết luận thanh toán thất bại và hủy luôn đơn hàng ngay lập tức?',
      'Trong môi trường Kubernetes dùng gRPC, vì sao chỉ dựa vào `ClusterIP` mặc định (`kube-proxy`) có thể gây hiện tượng 1 Pod gánh 100% tải còn 4 Pod khác ngồi chơi?',
    ],
  },
  quiz: [
    {
      id: 'm8-05-q1',
      kind: 'single',
      prompt: 'Tại sao các Microservice triển khai trên Docker/Kubernetes cần **Service Discovery** thay vì ghi cứng (hardcode) địa chỉ IP trong file cấu hình?',
      options: [
        'Mạng ảo bên trong Kubernetes không cấp địa chỉ IPv4 riêng cho từng Pod nên các dịch vụ chỉ liên lạc được qua tên',
        'Service Discovery tự động mã hóa mTLS toàn bộ lưu lượng nội bộ giúp thay thế hoàn toàn chứng chỉ SSL của Nginx',
        'Container/Pod tạo mới và scale liên tục khiến IP thay đổi động → cần Registry/DNS trỏ tới IP khỏe',
        'Ghi cứng IP làm vô hiệu hóa tính năng cân bằng tải tầng L7 và khóa chết mọi kết nối HTTP/2 gRPC',
      ],
      correctIndex: 2,
      explanation: 'Trong hạ tầng Cloud-Native, IP của container là tạm thời (ephemeral); Service Discovery cung cấp tên logic ổn định tự động ánh xạ tới các instance vừa vượt qua Health Check.',
    },
    {
      id: 'm8-05-q2',
      kind: 'single',
      prompt: 'Vì sao các kiến trúc Microservices (Database-per-Service) thường chọn **Saga Pattern** thay vì giao thức khóa phân tán **Two-Phase Commit (2PC)**?',
      options: [
        '2PC giữ khóa chặn đa DB làm tụt thông lượng, dễ kẹt khi Coordinator chết và không dùng được với API ngoài',
        'Saga Pattern đảm bảo đầy đủ cả 4 tính chất ACID bao gồm Isolation tự động mà không cần viết thêm logic nghiệp vụ bù trừ',
        'Giao thức Two-Phase Commit chỉ hoạt động trên cơ sở dữ liệu NoSQL nên không tương thích với PostgreSQL hay MySQL',
        'Saga gộp toàn bộ bước xử lý vào một lời gọi gRPC đồng bộ duy nhất nên đạt độ trễ ngang gọi hàm trong RAM',
      ],
      correctIndex: 0,
      explanation: '2PC hy sinh tính sẵn sàng (Availability) và thông lượng để giữ khóa đồng bộ đa máy chủ; Saga chia nhỏ thành các Local ACID Transaction kèm giao dịch bù trừ để đạt độ sẵn sàng cao và nhất quán cuối cùng.',
    },
    {
      id: 'm8-05-q3',
      kind: 'incident',
      context: 'Một nền tảng đặt tour triển khai **Saga Choreography** qua Kafka cho quy trình gồm **9 Microservice** (`Flight → Hotel → Car → Insurance → Voucher → Wallet → Bank → Invoice → Loyalty`). Sau 6 tháng phát triển, mỗi khi có đơn kẹt lỗi không kỹ sư nào biết luồng sự kiện đang dừng ở dịch vụ nào, thậm chí xuất hiện vòng lặp sự kiện vô hạn giữa `Voucher` và `Wallet`!',
      prompt: 'Hướng tái cấu trúc kiến trúc nào giải quyết triệt để vấn đề này?',
      options: [
        'Giữ nguyên Choreography nhưng giảm số Partition của tất cả Topic Kafka về `1` để ép mọi sự kiện chạy tuần tự toàn cục',
        'Gộp toàn bộ 9 cơ sở dữ liệu vào chung một cụm PostgreSQL để chuyển về dùng giao dịch Two-Phase Commit truyền thống',
        'Bỏ toàn bộ giao dịch bù trừ ở các dịch vụ phụ và chỉ giữ lại một bước kiểm tra cuối cùng ở `Payment Service`',
        'Chuyển sang Saga Orchestration (Temporal / Step Functions) để tập trung trạng thái và bù trừ vào 1 nơi',
      ],
      correctIndex: 3,
      explanation: 'Choreography chỉ phù hợp luồng siêu gọn 2–3 bước; khi lên 6–9 bước phức tạp sẽ nhanh chóng biến thành "mạng nhện sự kiện". Saga Orchestration đưa toàn bộ điều phối về 1 bản đồ duy nhất rõ ràng.',
    },
    {
      id: 'm8-05-q4',
      kind: 'incident',
      context: 'Đội Backend chuyển kết nối nội bộ từ `Order Orchestrator` sang `Flight Service` từ REST (HTTP/1.1) sang **gRPC (HTTP/2)** trên Kubernetes Service mặc định (`ClusterIP`). Khi lưu lượng tăng cao, SRE scale `flight-svc` từ 1 Pod lên **5 Pod**, nhưng Dashboard Grafana cho thấy Pod #1 vẫn chạy **99% CPU** còn 4 Pod mới bật chạy **0% CPU**!',
      prompt: 'Nguyên nhân gốc rễ và giải pháp đúng chuẩn là gì?',
      options: [
        'CoreDNS mặc định cache địa chỉ IP của Pod #1 trong 24 giờ → chỉ cần giảm TTL bản ghi DNS xuống 1 giây để chia tải đều',
        'gRPC giữ 1 kết nối TCP HTTP/2 dài còn `kube-proxy` chỉ LB tầng L4 → cần Headless Service hoặc Service Mesh L7',
        'Bốn Pod mới khởi động chưa nhận được biến môi trường từ ConfigMap nên tự động từ chối mọi yêu cầu gRPC từ Orchestrator',
        'Chuẩn Protocol Buffers không hỗ trợ cân bằng tải ngang trên nhiều Pod → bắt buộc chuyển ngược toàn bộ về REST JSON',
      ],
      correctIndex: 1,
      explanation: 'Cân bằng tải tầng L4 không nhìn thấy từng request HTTP/2 ghép kênh trên cùng 1 kết nối TCP; muốn chia đều gRPC giữa các Pod bắt buộc phải cân bằng tải ở tầng L7.',
    },
    {
      id: 'm8-05-q5',
      kind: 'single',
      prompt: 'Hai tính chất bắt buộc phải có ở mọi **Compensating Transaction** (VD: `CancelHotel`, `RefundPayment`) trong Saga Pattern là gì?',
      options: [
        'Phải chạy lệnh `DELETE` xóa vĩnh viễn bản ghi gốc khỏi Database để trạng thái giống hệt lệnh `SQL ROLLBACK`',
        'Phải khóa toàn bộ bảng liên quan ở chế độ `SERIALIZABLE` cho tới khi tất cả dịch vụ khác hoàn tất hủy bỏ',
        'Phải Idempotent để gọi lặp không hủy/hoàn tiền đúp, và được Retry bền bỉ tới khi xong',
        'Phải thực thi đồng bộ trong dưới 50 ms và tự động bỏ qua nếu mạng nội bộ gặp lỗi timeout tạm thời',
      ],
      correctIndex: 2,
      explanation: 'Vì lệnh bù trừ chắc chắn sẽ phải retry khi mạng chập chờn hoặc Orchestrator khởi động lại, tính Idempotent giúp tránh thảm họa hoàn tiền 2 lần hay nhả dư 2 ghế máy bay!',
    },
    {
      id: 'm8-05-q6',
      kind: 'single',
      prompt: 'Trong Saga Pattern, kỹ thuật **Semantic Lock (Khóa ngữ nghĩa)** (lưu bản ghi ở trạng thái `PENDING` cho tới khi vượt qua Pivot mới đổi thành `CONFIRMED`) giải quyết nhược điểm nào của Saga so với ACID?',
      options: [
        'Khắc phục việc Saga thiếu Isolation (Cô lập) — tránh giao dịch khác thao tác nhầm lên dữ liệu dở dang',
        'Khắc phục việc Saga thiếu Durability (Độ bền) — đảm bảo bản ghi không bị mất khi ổ cứng Database khởi động lại',
        'Khắc phục việc Saga thiếu Atomicity cục bộ — cho phép gộp nhiều bước của các Microservices vào 1 lệnh COMMIT',
        'Khắc phục giới hạn cân bằng tải tầng L4 — giúp định tuyến đúng các gói tin bù trừ về cùng một Pod ban đầu',
      ],
      correctIndex: 0,
      explanation: 'Mỗi Local Transaction trong Saga commit ngay lập tức xuống DB riêng nên không có Isolation tự động; Semantic Lock dùng trạng thái nghiệp vụ (`PENDING` / `CONFIRMED` / `CANCELLED`) để bảo vệ tính nhất quán nhìn thấy.',
    },
  ],
  interview: [
    {
      question: 'Phân loại 3 nhóm giao dịch trong một quy trình Saga theo Chris Richardson: **Compensatable**, **Pivot** và **Retriable**. Cho ví dụ cụ thể với bài toán đặt combo du lịch.',
      answer:
        '(1) **Compensatable Transactions** (nằm trước Pivot, có thể hoàn tác dễ dàng bằng nghiệp vụ đối ứng): `Giữ vé máy bay (PENDING)` và `Giữ phòng khách sạn (PENDING)` dùng Semantic Lock. (2) **Pivot Transaction** (điểm bản lề quyết định — nếu thành công thì cả Saga buộc phải đi tới đích; nếu thất bại thì chạy ngược bù trừ các bước trước): `Trừ tiền thẻ / ví thanh toán`. (3) **Retriable Transactions** (nằm sau Pivot, được thiết kế thử lại bền bỉ tới khi xong 100%): `Chốt xác nhận vé (CONFIRMED)`, `Chốt phòng (CONFIRMED)` và `Gửi email vé điện tử`.',
    },
    {
      question: 'Nếu máy chủ **Saga Orchestrator** bị sập nguồn ngay giữa lúc đang thực thi bước bù trừ `C2` và chưa kịp gọi `C1`, hệ thống đảm bảo không làm treo dữ liệu bằng cách nào?',
      answer:
        'Bằng nguyên lý **Durable Execution (State Persistence)**: mọi chuyển đổi trạng thái của Saga (`STARTED → FLIGHT_HELD → HOTEL_HELD → COMPENSATING → HOTEL_CANCELLED → ...`) đều được ghi bền bỉ xuống Database (`saga_instances` table + Transactional Outbox) hoặc Event History của Workflow Engine như **Temporal.io**. Khi một instance Orchestrator khác (hoặc chính nó sau khi restart) quét các Saga chưa ở trạng thái kết thúc (`COMPLETED`/`ABORTED`), nó đọc đúng bước đang dở và gửi tiếp lệnh `C1` (an toàn tuyệt đối nhờ `C1` là Idempotent theo `sagaId`).',
    },
    {
      question: 'Làm sao phát hiện và xử lý một phiên Saga bị treo lơ lửng (**Stuck Saga** — mãi ở trạng thái `WAITING_PAYMENT` suốt 2 tiếng) do Webhook thanh toán bị rớt mạng?',
      answer:
        'Không bao giờ chờ đợi thụ động vô thời hạn! Mọi bước bất đồng bộ trong Orchestrator bắt buộc có **Step Timeout** (VD: 5 phút). Khi hết timeout mà chưa nhận phản hồi, Orchestrator kích hoạt **Active Reconciliation**: chủ động gọi API truy vấn trạng thái thật của giao dịch ở phía `Payment` (`GET /payments?idempotencyKey=saga_77`). Chỉ khi nhận câu trả lời chắc chắn `FAILED/NOT_FOUND` mới chạy bù trừ; nếu hóa ra đối tác đã trừ tiền rồi (`SUCCEEDED`) thì tiếp tục đi tới bước `CONFIRMED` — kết hợp Metric & Alert báo động khi `stuck_sagas > 0`.',
    },
  ],
  deliverable: {
    title: 'Thiết kế đặc tả Saga Orchestration hoàn chỉnh cho luồng "Mua Vé Concert + Khóa Voucher + Giao Vé Tận Nhà"',
    brief: `Khi khách hàng mua vé concert trên hệ thống Microservices gồm 4 dịch vụ có DB độc lập: \`Ticket\`, \`Voucher\`, \`Payment\`, \`Delivery\`.
Hãy lập bản thiết kế kiến trúc Saga hoàn chỉnh gồm 4 phần:
1) Bảng đặc tả thứ tự 4 bước chuẩn xác, phân loại rõ **Compensatable**, **Pivot** và **Retriable** kèm trạng thái **Semantic Lock**
2) Danh sách **Compensating Transactions** tương ứng (nêu rõ cách thiết kế Idempotent)
3) Cơ chế lưu trạng thái bền bỉ (**Saga Execution Log**) để phục hồi nếu Orchestrator crash giữa chừng
4) Cách xử lý khi bước \`Payment\` bị **Timeout 10 giây** (không rõ đã trừ tiền hay chưa).`,
    rubric: [
      '30% Sắp xếp đúng thứ tự nghiệp vụ: `1. Giữ ghế Ticket (PENDING)` → `2. Khóa Voucher (LOCKED)` → `3. Payment (Pivot)` → `4. Chốt CONFIRMED + Tạo đơn Delivery (Retriable)`',
      '25% Xác định đúng Compensating Transactions ngược LIFO (`UnlockVoucher` → `ReleaseTicket`) kèm cơ chế Idempotent theo `sagaId` và Retry Exponential Backoff',
      '25% Mô tả rõ bảng `saga_instances` / Durable Workflow (Temporal) giúp khôi phục chạy tiếp đúng bước dang dở khi Orchestrator restart',
      '20% Xử lý chính xác kịch bản Payment Timeout bằng Step Timeout + Active Reconciliation (hỏi lại trạng thái thật trước khi quyết định đi tiếp hay hoàn tác)',
    ],
    sampleSolution: `### 1. Bảng đặc tả 4 bước Saga (Theo chuẩn Compensatable → Pivot → Retriable)
| Bước | Service | Hành động thuận (\`Ti\`) | Phân loại | Giao dịch bù trừ (\`Ci\`) nếu lỗi sau đó |
|---|---|---|---|---|
| 1 | \`Ticket\` | Giữ ghế trạng thái \`PENDING\` (Semantic Lock) | **Compensatable** | \`C1: ReleaseTicket\` (Chuyển \`PENDING → AVAILABLE\`) |
| 2 | \`Voucher\` | Đánh dấu mã giảm giá \`LOCKED\` | **Compensatable** | \`C2: UnlockVoucher\` (Trả mã về \`ACTIVE\`) |
| 3 | \`Payment\` | Trừ tiền thẻ/ví (header \`Idempotency-Key: sagaId\`) | **Pivot Transaction** | *(Điểm bản lề: nếu thất bại chắc chắn → chạy \`C2 → C1\`)* |
| 4 | \`Ticket\` + \`Delivery\` | Chốt vé \`CONFIRMED\`, tạo vận đơn & gửi email xác nhận | **Retriable** | *(Không hủy: Retry bền bỉ cho tới khi xong 100%!)* |

### 2. Đảm bảo Idempotent cho lệnh bù trừ (\`C2 → C1\`)
- Mọi lệnh bù trừ đều mang theo \`sagaId\`. Tại \`Voucher Service\`, \`UnlockVoucher(sagaId)\` kiểm tra điều kiện nguyên tử \`UPDATE vouchers SET status='ACTIVE', locked_by=NULL WHERE code=:code AND locked_by=:sagaId AND status='LOCKED'\`. Dù Orchestrator retry 5 lần vẫn chỉ mở khóa đúng 1 lần!
- Tương tự tại \`Ticket Service\`, \`ReleaseTicket(sagaId)\` chỉ nhả ghế nếu đúng đang bị khóa bởi \`sagaId\` đó.

### 3. Lưu trạng thái bền bỉ chống Orchestrator Crash
- Mỗi lần chuyển bước (\`STARTED → TICKET_HELD → VOUCHER_LOCKED → PAYMENT_PENDING → COMPENSATING → ABORTED\`), Orchestrator ghi bền bỉ vào bảng \`saga_instances(saga_id, step, status, updated_at)\` (hoặc chạy trên **Temporal.io**).
- Khi pod Orchestrator khởi động lại, Worker quét các phiên chưa ở trạng thái kết thúc và tiếp tục gửi đúng lệnh/lệnh bù trừ đang dở.

### 4. Xử lý khi \`Payment\` bị Timeout 10 giây
- Tuyệt đối **KHÔNG** vội hủy vé hay trừ lại tiền ngay! Orchestrator giữ nguyên trạng thái \`PAYMENT_PENDING\` và kích hoạt **Active Reconciliation** gọi \`GET /api/payments/by-key/{sagaId}\` với backoff (\`5s → 15s → 60s\`):
  - Nếu ngân hàng trả \`SUCCEEDED\` → tiếp tục sang Bước 4 (\`CONFIRMED\` + \`Delivery\`).
  - Nếu ngân hàng trả \`FAILED\` hoặc \`NOT_FOUND\` (và đã hết hạn giao dịch) → chạy bù trừ ngược \`C2: UnlockVoucher → C1: ReleaseTicket\`.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Trong thực tế có một ca cực hiếm: khách đã bị trừ tiền thành công (vượt qua Pivot), nhưng ngay tích tắc sau bước `ConfirmFlight` bị hãng hàng không đối tác báo từ chối vì họ lỡ bán quá số ghế (overbooking) — bạn xử lý ca này trong Saga như thế nào?',
      expectedPoints: 'Thừa nhận thực tế rằng khi tích hợp đối tác bên ngoài, ngay cả bước sau Pivot đôi khi vẫn có thể gặp lỗi nghiệp vụ không thể retry mãi! Lúc đó Saga rẽ sang nhánh **Post-Pivot Compensation mở rộng**: tự động kích hoạt lệnh **`RefundPayment`** (tạo giao dịch hoàn tiền mới Idempotent kèm audit log), chạy `CancelHotel` nhả phòng khách sạn, gửi thông báo xin lỗi + mã voucher bồi thường cho khách và tạo ticket mức ưu tiên cao để đội CSKH xác nhận tiền đã về tài khoản khách.',
    },
    {
      role: 'Security Lead',
      question: 'Khi 20 Microservices giao tiếp nội bộ với nhau qua Service Discovery (Kubernetes DNS) và Saga Command Bus, làm sao ngăn chặn một container bị kẻ tấn công chiếm quyền (compromised pod) giả mạo gọi thẳng API `POST /internal/refund` hoặc `POST /tickets/confirm` của dịch vụ khác?',
      expectedPoints: 'Áp dụng mô hình **Zero-Trust Networking** nội bộ — không bao giờ tin cậy mạng LAN trong cluster chỉ vì nó là IP nội bộ! Cụ thể: (1) Bật **mTLS (Mutual TLS)** giữa mọi dịch vụ qua Service Mesh (Istio/Linkerd) để xác thực danh tính mật mã của từng Service Account; (2) Áp dụng **Authorization Policy / NetworkPolicy** trên K8s: chỉ duy nhất `Saga Orchestrator` được phép gọi `Confirm` và `Refund` trên `Ticket/Payment`; (3) Gắn chữ ký hoặc **Short-lived Internal JWT** kèm phạm vi quyền tối thiểu (Least Privilege) và ghi Audit Log đầy đủ mọi lệnh bù trừ/hoàn tiền.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Một buổi chiều bạn thấy biểu đồ Metric `stuck_sagas` (các phiên Saga nằm ở trạng thái `PENDING` quá 15 phút) tăng vọt lên 400 phiên. Bạn kiểm tra những gì và cần cơ chế gì để xử lý an toàn mà không làm khách mất tiền oan?',
      expectedPoints: 'Kiểm tra theo 3 hướng: (1) Xem 400 phiên đang kẹt tập trung ở **cùng 1 bước nào** (VD: 99% kẹt ở `PAYMENT_PENDING` → cổng thanh toán/ngân hàng đang timeout hoặc Webhook không về); (2) Kiểm tra kết nối giữa Orchestrator tới Command Bus/Kafka và `Saga State DB` (có hết connection pool hay chết worker reconciliation không?); (3) Tuyệt đối không chạy script ép hủy mù quáng — phải dùng công cụ **Active Reconciliation** đối soát trạng thái thật từ đối tác/Payment trước, chỉ hoàn tác khi đã xác minh chắc chắn chưa trừ tiền, và đặt Circuit Breaker tạm ngưng nhận combo mới nếu đối tác đang sập diện rộng.',
    },
  ],
};

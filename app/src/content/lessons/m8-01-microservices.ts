import type { Lesson } from '../../types';

export const m8_01_microservices: Lesson = {
  slug: 'm8-01-microservices',
  module: 8,
  order: 1,
  code: '8.1',
  simulator: 'circuit-breaker',
  title: 'Monolith & Microservices giao tiếp',
  subtitle:
    'Hiểu rạch ròi gọi hàm trong RAM (Modular Monolith) vs gọi qua mạng (Microservices), 8 ngộ nhận kinh điển về hệ phân tán, hiệu ứng domino Cascading Failure và bộ 4 lá chắn Timeout – Retry – Bulkhead – Circuit Breaker.',
  minutes: 22,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Biết cách đánh giá đúng lúc nào nên giữ Modular Monolith vs tách Microservices, đồng thời thiết kế đầy đủ lớp phòng thủ (Timeout, Retry + Jitter, Bulkhead, Circuit Breaker) để 1 dịch vụ phụ gặp lỗi không bao giờ đánh sập dây chuyền cả hệ thống.',
    applications: [
      {
        situation: 'Gọi API giữa các dịch vụ nội bộ trong luồng Đặt hàng / Thanh toán trên Production',
        howYouUseIt:
          'Luôn cấu hình tường minh Connect Timeout, Read Timeout, tách Connection Pool (Bulkhead) và bọc Circuit Breaker kèm Fallback để một dịch vụ phụ bị treo không làm cạn Thread Pool của toàn bộ Backend.',
      },
      {
        situation: 'Tham gia họp thiết kế hệ thống (Architecture Review) cho dự án mới của công ty hoặc startup',
        howYouUseIt:
          'Đưa ra lập luận dựa trên quy mô team, độ trễ mạng và chi phí vận hành để bảo vệ kiến trúc Modular Monolith sạch sẽ, tránh rơi vào bẫy Distributed Monolith tốn kém.',
      },
      {
        situation: 'Ứng cứu sự cố Production (On-call Incident) khi hệ thống sập dây chuyền lúc cao điểm',
        howYouUseIt:
          'Nhận diện ngay dấu hiệu Cascading Failure và Retry Storm qua biểu đồ Thread Pool / Latency, bật cờ ngắt mạch thủ công (Manual Circuit Open) cho dịch vụ phụ đang nghẽn để cứu ngay luồng mua hàng sống còn.',
      },
    ],
    usedBy: ['Backend Developer', 'System Architect', 'DevOps / SRE', 'Tech Lead'],
  },
  outcomes: [
    'Phân biệt bản chất Modular Monolith (gọi hàm nội RAM ~10 nano-giây) vs Microservices (gọi qua mạng HTTP/gRPC/Queue kèm độ trễ và lỗi một phần)',
    'Nắm vững 8 ngộ nhận về hệ thống phân tán (Fallacies of Distributed Computing) và vai trò của Service Discovery trong môi trường container động',
    'Giải thích cơ chế lỗi dây chuyền (Cascading Failure) và bão thử lại (Retry Storm) khi 1 dịch vụ phụ bị chậm làm kẹt toàn bộ Thread Pool',
    'Thiết kế bộ 4 lá chắn chuẩn Production: Timeout chặt, Retry có Exponential Backoff + Jitter, Bulkhead cô lập tài nguyên và Circuit Breaker (`Closed → Open → Half-Open`)',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client (Khách hàng)', sublabel: 'POST /checkout', x: 115, y: 230 },
    { id: 'discovery', kind: 'dns', label: 'Service Registry', sublabel: 'Consul / K8s DNS', x: 370, y: 100 },
    { id: 'order', kind: 'server', label: 'Order Service', sublabel: 'Timeout + Circuit Breaker', x: 370, y: 230 },
    { id: 'pay', kind: 'server', label: 'Payment Service', sublabel: 'Đồng bộ (gRPC / REST)', x: 660, y: 120 },
    { id: 'ship', kind: 'server', label: 'Shipping Service', sublabel: 'Đang treo 30s! (Chậm)', x: 660, y: 345 },
    { id: 'queue', kind: 'queue', label: 'Message Queue', sublabel: 'Giao tiếp bất đồng bộ', x: 865, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'order', label: 'Đặt hàng' },
    { from: 'order', to: 'discovery', label: 'Tra IP service động', dashed: true },
    { from: 'order', to: 'pay', label: '1. Trừ tiền (Sync)' },
    { from: 'order', to: 'ship', label: '2. Tính phí ship (Sync rủi ro!)' },
    { from: 'order', to: 'queue', label: 'Hoặc đẩy sự kiện Async', dashed: true },
  ],
  steps: [
    {
      title: 'Monolith: Mọi module chung 1 tiến trình RAM — gọi hàm chỉ tốn 10 nano-giây!',
      shortTitle: 'Monolith',
      phase: 'setup',
      body: 'Khi dự án còn gọn, toàn bộ nghiệp vụ (`Order`, `Payment`, `Shipping`) nằm chung trong **1 ứng dụng duy nhất (Monolith)**. Khi khách bấm đặt hàng, hàm `order.create()` gọi thẳng `payment.charge()` trong cùng bộ nhớ RAM: mất khoảng **10 nano-giây**, truyền thẳng object không cần đóng gói JSON, không bao giờ rớt mạng và dùng chung 1 ACID Transaction của Database.',
      callouts: [
        {
          kind: 'key',
          title: 'Modular Monolith không phải là "code rác"!',
          text: 'Một Monolith được chia thư mục và ranh giới module rõ ràng (**Modular Monolith**) chạy cực nhanh, dễ debug và dễ bảo trì gấp nhiều lần một hệ Microservices thiết kế vội.',
        },
      ],
      visibleNodes: ['client', 'order'],
      highlight: ['order'],
      packets: [
        { from: 'client', to: 'order', type: 'request', label: 'POST /checkout (gọi hàm nội RAM)' },
        { from: 'order', to: 'client', type: 'response', label: '200 OK (Nhanh, 1 ACID Transaction)' },
      ],
      metrics: { 'Tốc độ gọi nội bộ': '~10 nano-giây', 'Rủi ro rớt mạng nội bộ': '0%' },
    },
    {
      title: 'Tách thành Microservices: Lời gọi hàm bỗng hóa thành cuộc gọi qua mạng!',
      shortTitle: 'Tách service',
      phase: 'setup',
      body: 'Khi tổ chức phình to lên 50–100 kỹ sư, nhiều team cùng sửa chung 1 codebase bắt đầu giẫm chân nhau lúc deploy. Ta tách `Order`, `Payment`, `Shipping` ra các máy chủ / container độc lập (**Microservices**). Đổi lại, mỗi lời gọi hàm trong RAM trước kia giờ trở thành **cuộc gọi qua mạng (REST hoặc gRPC)**: phải đóng gói dữ liệu (Serialize), đi qua switch/router, rồi giải gói ở đầu bên kia!',
      visibleNodes: ['client', 'order', 'pay', 'ship'],
      highlight: ['order', 'pay', 'ship'],
      packets: [
        { from: 'client', to: 'order', type: 'request', label: 'POST /checkout' },
        { from: 'order', to: 'pay', type: 'request', label: 'gRPC Charge()' },
        { from: 'order', to: 'ship', type: 'request', label: 'HTTP GET /shipping-fee' },
      ],
      metrics: { 'Độ trễ mạng': '2–50 ms (chậm hơn ~100.000×)', 'Triển khai': 'Mỗi team deploy độc lập' },
    },
    {
      title: 'Ngộ nhận #5: IP máy chủ đổi liên tục → Cần Service Discovery để tìm nhau',
      shortTitle: 'Tìm địa chỉ',
      phase: 'setup',
      body: 'Trong Kubernetes hay AWS ECS, các bản sao (Pod/Container) của `Payment Service` liên tục tự tắt, khởi động lại hoặc nhân bản thêm khi đông khách — mỗi lần như vậy chúng nhận một **địa chỉ IP mới hoàn toàn**! Vì thế `Order` tuyệt đối không được gắn cứng IP mà phải hỏi **Service Registry / DNS nội bộ** (như Kubernetes DNS, Consul) để lấy danh sách IP đang khỏe mạnh.',
      visibleNodes: ['order', 'discovery', 'pay', 'ship'],
      highlight: ['discovery', 'order'],
      packets: [
        { from: 'order', to: 'discovery', type: 'dns', label: 'Tra IP của payment-svc?' },
        { from: 'discovery', to: 'order', type: 'response', label: '10.24.1.8, 10.24.1.19 (Healthy)' },
        { from: 'order', to: 'pay', type: 'request', label: 'Gọi tới IP khỏe mạnh' },
      ],
      metrics: { 'Địa chỉ IP': 'Động (Ephemeral)', 'Cơ chế tìm nhau': 'Service Discovery + Health Check' },
    },
    {
      title: 'Sự thật tàn khốc của mạng: Lỗi một phần (Partial Failure) luôn xảy ra!',
      shortTitle: 'Mạng chậm',
      phase: 'problem',
      body: 'Trong Monolith, hoặc cả tiến trình cùng sống hoặc cùng chết. Nhưng trong Microservices xuất hiện thứ đáng sợ hơn nhiều: **Partial Failure** — `Order` và `Payment` vẫn khỏe 100%, nhưng riêng `Shipping Service` bỗng bị khóa bảng Database nên mỗi request bị treo đúng **30 giây** mới trả lời (hoặc im bặt không hồi âm)!',
      callouts: [
        {
          kind: 'myth',
          title: 'Dịch vụ CHẬM còn nguy hiểm hơn dịch vụ CHẾT HẲN!',
          text: 'Nếu `Shipping` tắt hẳn, TCP trả `Connection Refused` ngay trong 1 ms. Nhưng nếu nó treo 30 giây, mọi luồng đang gọi tới nó sẽ bị giữ chân bất động cho đến khi hết sạch tài nguyên!',
        },
      ],
      visibleNodes: ['client', 'order', 'pay', 'ship'],
      highlight: ['ship'],
      packets: [
        { from: 'order', to: 'pay', type: 'response', label: 'Payment OK (18 ms)' },
        { from: 'order', to: 'ship', type: 'error', label: 'Shipping treo 30.000 ms...' },
      ],
      metrics: { 'Trạng thái Payment': 'Khỏe 100%', 'Trạng thái Shipping': 'Treo 30 giây!' },
    },
    {
      title: 'Thảm họa Domino (Cascading Failure): 1 dịch vụ phụ đánh sập cả sàn!',
      shortTitle: 'Domino sập',
      phase: 'problem',
      body: 'Giả sử `Order Service` có **200 Worker Thread** để phục vụ khách. Vì lập trình viên quên đặt Timeout khi gọi `Shipping`, mỗi khách đặt hàng lại giữ cứng 1 Thread chờ suốt 30 giây. Chỉ cần 200 khách bấm đặt hàng trong 10 giây là **200/200 Thread của `Order` bị khóa cứng** → khách mới vào nhận lỗi `503 Service Unavailable` → cả sàn thương mại ngừng bán dù `Payment` vẫn hoàn toàn khỏe mạnh!',
      visibleNodes: ['client', 'order', 'pay', 'ship'],
      highlight: ['order', 'ship'],
      packets: [
        { from: 'client', to: 'order', type: 'request', label: '500 khách cùng bấm Đặt hàng' },
        { from: 'order', to: 'ship', type: 'error', label: 'Kẹt cứng 200/200 Threads!' },
        { from: 'order', to: 'client', type: 'error', label: '503 Order sập lây theo Shipping!' },
      ],
      metrics: { 'Thread Pool Order': '200/200 bị khóa cứng', 'Thiệt hại': 'Sập dây chuyền toàn hệ thống' },
    },
    {
      title: 'Lá chắn #1 & #2: Timeout chặt + Bulkhead (Vách ngăn khoang tàu)',
      shortTitle: 'Timeout & BH',
      phase: 'solution',
      body: 'Để chặn thảm họa domino, trước hết ta đặt **Timeout chặt** (VD: Connect 500 ms, Read 1.500 ms) để không bao giờ chờ vô hạn. Kế đến ta áp dụng **Bulkhead** (giống vách ngăn kín nước trên tàu thủy): cấp riêng tối đa **20 kết nối** cho `Shipping` và **150 kết nối** cho `Payment`. Nếu `Shipping` chậm, nó chỉ làm đầy đúng khoang 20 kết nối đó — 150 kết nối cho luồng thanh toán vẫn chạy phà phà!',
      callouts: [
        {
          kind: 'good',
          title: 'Quy tắc Retry an toàn',
          text: 'Chỉ Retry các lỗi tạm thời (timeout/503) với **Exponential Backoff + Full Jitter** và chỉ Retry ở 1 tầng duy nhất để tránh khuếch đại thành **Retry Storm**!',
        },
      ],
      visibleNodes: ['client', 'order', 'pay', 'ship'],
      highlight: ['order', 'pay'],
      packets: [
        { from: 'order', to: 'pay', type: 'response', label: 'Khoang Payment (150 conn): OK!' },
        { from: 'order', to: 'ship', type: 'lost', label: 'Khoang Shipping (20 conn): Cắt ở 1.5s' },
      ],
      metrics: { 'Read Timeout': '1.500 ms (thay vì ∞)', 'Bulkhead': 'Cô lập khoang tài nguyên' },
    },
    {
      title: 'Lá chắn #3: Circuit Breaker bật OPEN — Ngắt mạch & Trả Fallback trong 1 ms!',
      shortTitle: 'Circuit Open',
      phase: 'solution',
      body: 'Ngay cả khi đã đặt Timeout 1.5 giây, nếu `Shipping` đang chết hẳn thì bắt hàng nghìn khách chờ uổng 1.5 giây vẫn vừa chậm vừa giáng thêm tải lên `Shipping`. **Circuit Breaker** (cầu dao điện) giải quyết triệt để: khi thấy tỉ lệ lỗi vượt ngưỡng (VD: >50% trong 20 request), cầu dao nhảy từ **`Closed`** sang **`Open`** — chặn đứng lời gọi ra ngoài và trả ngay **Fallback** (phí ship tiêu chuẩn 25.000đ) trong **1 ms**!',
      callouts: [
        {
          kind: 'changed',
          title: 'Fail-Fast cứu cả hai phía!',
          text: 'Trạng thái `OPEN` vừa giúp khách hàng nhận phản hồi tức thì (1 ms), vừa cho `Shipping Service` khoảng thở yên tĩnh để hồi phục thay vì bị dội bom request liên tục.',
        },
      ],
      visibleNodes: ['client', 'order', 'ship'],
      highlight: ['order'],
      packets: [
        { from: 'client', to: 'order', type: 'request', label: 'POST /checkout' },
        { from: 'order', to: 'ship', type: 'lost', label: 'Cầu dao OPEN — Không gửi gói!' },
        { from: 'order', to: 'client', type: 'response', label: '200 OK (Fallback phí ship 25k)' },
      ],
      metrics: { 'Trạng thái cầu dao': 'OPEN (Đang ngắt mạch)', 'Độ trễ phản hồi': '~1 ms (Fail-Fast!)' },
    },
    {
      title: 'Tự động hồi phục: Trạng thái Half-Open thả request thăm dò',
      shortTitle: 'Half-Open',
      phase: 'solution',
      body: 'Cầu dao không thể ngắt mãi mãi. Sau khoảng thời gian nghỉ nguội (**Cooldown**, VD: 30 giây), Circuit Breaker tự chuyển sang **`Half-Open`**: chỉ cho phép lọt qua **3 request thăm dò** sang `Shipping`. Nếu cả 3 đều thành công → đóng cầu dao lại (**`Closed`**) đón 100% lưu lượng! Nếu vẫn lỗi → lập tức quay lại **`Open`** thêm 30 giây nữa.',
      visibleNodes: ['order', 'ship'],
      highlight: ['order', 'ship'],
      packets: [
        { from: 'order', to: 'ship', type: 'syn', label: 'Half-Open: Thả thử 3 req...' },
        { from: 'ship', to: 'order', type: 'response', label: '3/3 OK → Đóng mạch CLOSED!' },
      ],
      metrics: { 'Vòng đời cầu dao': 'CLOSED → OPEN → HALF-OPEN', 'Hồi phục': 'Tự động, không sốc tải' },
    },
    {
      title: 'Tổng kết: Kết hợp Sync có lá chắn & Async qua Queue — và nhớ "Monolith First"!',
      shortTitle: 'Sync & Async',
      phase: 'recap',
      body: 'Thiết kế giao tiếp chuẩn mực chia làm 2 đường rõ ràng: việc **bắt buộc có kết quả ngay** (như `Payment`) gọi đồng bộ (**Sync**) có đủ Timeout + Bulkhead + Circuit Breaker; việc **không cần chờ ngay** (gửi email, tạo vận đơn, tích điểm) đẩy bất đồng bộ (**Async**) qua **Message Queue** để cắt đứt hoàn toàn sự phụ thuộc! Và nhớ lời Martin Fowler: hãy bắt đầu bằng **Modular Monolith** cho đến khi thực sự cần tách.',
      callouts: [
        {
          kind: 'key',
          title: 'Design for Failure',
          text: 'Ở quy mô phân tán, câu hỏi không phải là "Liệu dịch vụ kia có lỗi không?" mà là "Khi nó lỗi lúc 2 giờ sáng, hệ thống của ta sẽ phản ứng thế nào để khách vẫn mua được hàng?"',
        },
      ],
      visibleNodes: ['client', 'order', 'pay', 'queue'],
      highlight: ['order', 'pay', 'queue'],
      packets: [
        { from: 'order', to: 'pay', type: 'request', label: 'Sync: Timeout + Circuit Breaker' },
        { from: 'order', to: 'queue', type: 'event', label: 'Async: OrderPaid (không chặn)' },
        { from: 'order', to: 'client', type: 'response', label: '200 OK ổn định 99.99%' },
      ],
      metrics: { 'Kiến trúc khởi đầu': 'Modular Monolith', 'Tư duy cốt lõi': 'Design for Failure' },
    },
  ],
  theory: {
    intro:
      'Nhiều người lầm tưởng tách phần mềm từ Monolith sang Microservices sẽ tự động giúp hệ thống "chạy nhanh hơn và hiện đại hơn". Thực tế hoàn toàn ngược lại: bạn đang đánh đổi lời gọi hàm siêu tốc trong bộ nhớ RAM lấy những cuộc gọi mạng đầy rủi ro xuyên qua hàng loạt nút trung gian. Hiểu thấu các quy luật khắc nghiệt của **hệ thống phân tán** là cột mốc chuyển mình từ lập trình viên tính năng sang kiến trúc sư hệ thống.',
    beginnerAnalogy: {
      headline:
        'Monolith là "Quán ăn gia đình 1 gian bếp", Microservices là "Chuỗi bếp trung tâm liên lạc qua bộ đàm" — và Circuit Breaker chính là "Cầu dao chống cháy cả tòa nhà"!',
      story:
        '- **Modular Monolith**: Đầu bếp phở, người pha nước và thu ngân đứng gọn trong **1 căn bếp rộng** chia khu vực ngăn nắp. Hô 1 tiếng là truyền đĩa ngay lập tức (~nhanh như gọi hàm trong RAM), cực ít sai sót và không tốn tiền thuê xe chở đồ giữa các phòng.\n- **Microservices**: Khi quán lớn thành tập đoàn 200 đầu bếp, họ tách Bếp chính, Quầy tráng miệng và Kho giao hàng sang **3 tòa nhà riêng biệt**. Mỗi tòa tự tuyển người, tự mở rộng khi đông khách — nhưng giờ phải gọi bộ đàm và chuyển khay qua đường phố (**gọi qua mạng**): bộ đàm có thể nhiễu sóng, đường có thể tắc!\n- **Cascading Failure (Domino)**: Một trưa nắng, quầy kem ở tòa nhà B hỏng máy làm kem khiến mỗi ly chờ 30 phút. Nếu toàn bộ 200 nhân viên phục vụ bàn ở tòa nhà A đều đứng chôn chân trước quầy kem chờ đợi không quay lại bưng phở → cả nhà hàng tê liệt hoàn toàn!\n- **Bulkhead & Circuit Breaker**: Quản lý lập tức quy định chỉ cử tối đa 10 nhân viên phụ trách quầy kem (**Bulkhead**), và thấy quầy kem trục trặc quá 5 đơn liên tiếp liền treo ngay biển *"Tạm ngừng kem 15 phút, tặng trái cây thay thế"* (**Circuit Breaker OPEN + Fallback**). Khách ăn phở vẫn ra món vèo vèo không ai bị ảnh hưởng!',
      mapping: [
        {
          realLife: 'Đầu bếp hô trực tiếp và truyền đĩa trong cùng 1 phòng',
          techConcept: 'In-process Function Call (Monolith)',
          meaning: 'Gọi hàm trong RAM: tốc độ ~10 nano-giây, không tốn chi phí mạng và không bao giờ mất gói.',
        },
        {
          realLife: 'Gọi điện qua tòa nhà khác chờ bên kia làm xong mới bước tiếp',
          techConcept: 'Synchronous RPC (REST / gRPC)',
          meaning: 'Đơn giản dễ hiểu nhưng tạo ghép nối chặt theo thời gian (Temporal Coupling) và chịu độ trễ mạng.',
        },
        {
          realLife: 'Gọi tổng đài hỏi xem hôm nay quầy kem chuyển sang phòng số mấy',
          techConcept: 'Service Discovery (K8s DNS / Consul)',
          meaning: 'Tự động tìm địa chỉ IP đang khỏe mạnh của các container luôn thay đổi.',
        },
        {
          realLife: 'Chỉ cử tối đa 10 người đứng đợi quầy kem, 190 người kia lo bưng phở',
          techConcept: 'Bulkhead Pattern (Vách ngăn khoang tàu)',
          meaning: 'Cô lập Thread Pool / Connection Pool riêng cho từng dịch vụ phụ để 1 nơi chậm không hút cạn tài nguyên chung.',
        },
        {
          realLife: 'Treo biển tạm ngừng món hỏng và tặng trái cây thay thế ngay lập tức',
          techConcept: 'Circuit Breaker (`Closed` / `Open` / `Half-Open`)',
          meaning: 'Ngắt lời gọi tới dịch vụ đang bệnh, trả Fallback trong 1 ms và tự thăm dò hồi phục sau cooldown.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Modular Monolith vs Microservices: Sự đánh đổi thực sự là gì?',
        paragraphs: [
          'Microservices sinh ra để giải quyết bài toán **mở rộng tổ chức (Organizational Scaling)** và **mở rộng độc lập phần nóng (Independent Scaling)** — KHÔNG phải để làm một request đơn lẻ chạy nhanh hơn. Khi tách 1 khối Monolith ra thành 10 Microservices, bạn đổi sự đơn giản của lập trình nội bộ lấy hàng loạt bài toán mạng khó nhằn:',
        ],
        table: {
          headers: ['Tiêu chí', 'Modular Monolith', 'Microservices'],
          rows: [
            ['Cách các module gọi nhau', 'Gọi hàm trong cùng RAM (~10 ns)', 'Gọi qua mạng HTTP/gRPC/Queue (2–50 ms)'],
            ['Tính toàn vẹn dữ liệu', '1 Database, 1 ACID Transaction đơn giản', 'Database-per-Service → cần Saga / Outbox (Eventual Consistency)'],
            ['Độ phức tạp triển khai & Debug', 'Thấp: 1 file build, 1 log tập trung, dễ trace', 'Cao: K8s, Service Discovery, Distributed Tracing (OpenTelemetry), CI/CD cho hàng chục repo'],
            ['Mở rộng quy mô (Scaling)', 'Phải nhân bản cả khối (Scale toàn bộ app)', 'Scale riêng dịch vụ nóng (VD: 50 pod Search, chỉ 2 pod Billing)'],
            ['Tự chủ của đội ngũ', 'Team > 30–50 người dễ xung đột code & lịch deploy', 'Mỗi team 5–8 người tự chọn công nghệ và deploy độc lập nhiều lần/ngày'],
          ],
        },
      },
      {
        heading: '2. 8 Ngộ nhận kinh điển về Hệ phân tán (Fallacies of Distributed Computing)',
        paragraphs: [
          'Được L. Peter Deutsch và các kỹ sư Sun Microsystems đúc kết từ năm 1994, nhưng hơn 30 năm sau hàng nghìn hệ thống Microservices hiện đại vẫn sập đúng vì lập trình viên ngầm tin vào 8 điều "tưởng như hiển nhiên" này:',
        ],
        table: {
          headers: ['#', 'Ngộ nhận nguy hiểm', 'Thực tế tàn khốc trên Production'],
          rows: [
            ['1', 'Mạng luôn đáng tin cậy', 'Switch hỏng, cáp quang biển đứt, DNS chập chờn, gói tin rớt — mọi lời gọi mạng đều CÓ THỂ thất bại!'],
            ['2', 'Độ trễ bằng 0', 'Gọi nối tiếp 8 Microservices × 30 ms = 240 ms chỉ riêng tiền đi đường, chưa tính query DB & parse JSON!'],
            ['3', 'Băng thông vô hạn', 'Gửi payload JSON 5 MB lặp lại hàng nghìn lần/giây làm nghẽn card mạng và đốt sạch CPU đóng gói.'],
            ['4', 'Mạng nội bộ luôn an toàn', 'Zero-Trust: chỉ cần 1 container bị lộ lỗ hổng là kẻ tấn công quét ngang toàn bộ mạng nội bộ nếu thiếu mTLS/Auth.'],
            ['5', 'Cấu trúc mạng không đổi', 'Pod Kubernetes chết và sinh mới với IP khác liên tục → bắt buộc có Service Discovery & Health Check.'],
            ['6', 'Chỉ có 1 quản trị viên', 'Nhiều team tự deploy phiên bản mới/cũ song song → mọi API & Event phải tương thích ngược (Backward Compatible).'],
            ['7', 'Chi phí vận chuyển bằng 0', 'Serialize JSON/Protobuf, bắt tay TLS và lưu lượng truyền qua lại giữa các Availability Zone trên AWS đều tốn CPU và tiền thật!'],
            ['8', 'Mạng đồng nhất', 'Hạ tầng pha trộn nhiều ngôn ngữ (Go, Java, Node.js, Python), hệ điều hành và chất lượng đường truyền khác nhau.'],
          ],
        },
      },
      {
        heading: '3. Service Discovery & Giao tiếp nội bộ: REST/JSON vs gRPC/Protobuf',
        paragraphs: [
          'Khi các Microservices chạy trong container với IP thay đổi liên tục, ta cần cơ chế **Service Discovery** (như Kubernetes CoreDNS + Service LoadBalancer hoặc Consul) để `Order Service` chỉ cần gọi tên logic `http://payment-svc:8080` mà không quan tâm phía sau đang có 2 hay 20 Pod đang chạy.',
          'Về giao thức đồng bộ giữa các Backend với nhau, ngoài **REST/JSON** dễ đọc dễ debug, các hệ thống lớn thường chuộng **gRPC** vì nó chạy trên **HTTP/2** (ghép kênh multiplexing nhiều request trên 1 kết nối TCP) và mã hóa nhị phân **Protocol Buffers (Protobuf)** nhỏ hơn 3–5×, parse nhanh hơn 5–10× so với JSON, đồng thời ép chặt hợp đồng dữ liệu (`.proto`) giữa các team khác ngôn ngữ.',
          'Trong môi trường Zero-Trust, các cuộc gọi nội bộ này còn được bọc **mTLS** (xác thực chứng chỉ 2 chiều qua Service Mesh như Istio/Envoy).',
        ],
        code: {
          language: 'text',
          caption: 'Sơ đồ Service Discovery (Kubernetes DNS) & gọi nội bộ có mTLS + Bulkhead',
          content: `Order Pod (10.24.0.5)
  │  1. DNS Lookup: payment-svc.prod.svc.cluster.local
  ▼
[Kubernetes CoreDNS / Service Registry]
  │  2. Trả Virtual IP (ClusterIP) trỏ tới các Pod đang pass Readiness Probe:
  │     • 10.24.1.12 (Healthy)   • 10.24.1.19 (Healthy)   ✗ 10.24.1.25 (Unhealthy - loại bỏ!)
  ▼
Order HTTP/gRPC Client (Bulkhead Pool: max 100 conn, Connect 500ms, Read 2000ms)
  │  3. Gọi gRPC Charge(orderId, amount) qua đường hầm mTLS (HTTP/2)
  ▼
Payment Pod (10.24.1.12) → Trả ChargeResponse { status: "OK" } trong 14 ms`,
        },
      },
      {
        heading: '4. Bộ 4 lá chắn chống Cascading Failure: Timeout, Retry, Bulkhead & Circuit Breaker',
        paragraphs: [
          'Tại sao một chuỗi gồm 4 dịch vụ gọi đồng bộ nối tiếp (`A → B → C → D`) lại mong manh đến vậy? Theo xác suất độc lập, nếu mỗi dịch vụ có độ sẵn sàng (Availability) là `99%`, thì độ sẵn sàng tổng thể của chuỗi 4 dịch vụ tụt xuống chỉ còn `0.99⁴ ≈ 96.06%` — tức mất tới hơn **14 ngày gián đoạn mỗi năm**! Do đó, mọi cuộc gọi mạng đồng bộ bắt buộc phải trang bị đủ 4 lớp bảo vệ:',
        ],
        bullets: [
          '**Timeout chặt (Connect + Read Timeout)**: Không bao giờ dùng timeout mặc định vô hạn. Đặt giới hạn thời gian rõ ràng và đảm bảo **Timeout Budget** (thời gian còn lại ở tầng sau phải nhỏ hơn tầng trước).',
          '**Retry có kiểm soát (Exponential Backoff + Full Jitter)**: Chỉ retry lỗi tạm thời (503, network timeout) cho thao tác Idempotent; tăng dần thời gian nghỉ (`100ms → 200ms → 400ms`) cộng thêm số ngẫu nhiên (Jitter) để tránh hàng nghìn máy gọi dồn vào đúng 1 tích tắc.',
          '**Bulkhead (Vách ngăn khoang tàu)**: Tách riêng Thread Pool / Connection Pool hoặc Semaphore cho từng dịch vụ downstream để 1 dịch vụ chậm không thể ăn sạch tài nguyên của toàn bộ tiến trình.',
          '**Circuit Breaker (Cầu dao ngắt mạch)**: Giám sát tỉ lệ lỗi trong cửa sổ trượt (Sliding Window). Vượt ngưỡng thì mở cầu dao (`OPEN`) trả Fallback ngay trong 1 ms, sau thời gian nghỉ chuyển sang `HALF-OPEN` thả vài request thăm dò trước khi đóng lại (`CLOSED`).',
        ],
        code: {
          language: 'text',
          caption: 'Máy trạng thái Circuit Breaker: Closed ↔ Open ↔ Half-Open (Resilience4j / Opossum / Envoy)',
          content: `          Tỉ lệ lỗi > 50% (trong cửa sổ 20 request gần nhất)
    ┌──────────────────────────────────────────────────────────┐
    │                                                          ▼
┌────────┐                                                ┌────────┐
│ CLOSED │  (Bình thường: cho mọi request đi qua)         │  OPEN  │ (Ngắt mạch!
└────────┘                                                └────────┘  Trả Fallback
    ▲                                                          │      ngay trong 1ms)
    │                                                          │
    │ 3/3 request thử                                          │ Hết thời gian nghỉ
    │ đều thành công                                           │ (Cooldown: 30 giây)
    │                                                          ▼
    │                                                    ┌───────────┐
    └────────────────────────────────────────────────────│ HALF-OPEN │
                     Chỉ cần 1 request thử thất bại      └───────────┘
         ◄─────────────────────────────────────────────────────┘ (Quay lại OPEN ngay!)`,
        },
      },
      {
        heading: '5. Nguyên tắc "Monolith First" — Khi nào thực sự nên tách Microservices?',
        paragraphs: [
          'Martin Fowler đúc kết từ hàng trăm dự án thất bại: hầu như mọi hệ thống Microservices thành công trên thế giới đều bắt đầu từ một **Monolith hoạt động tốt**, rồi chỉ tách dần từng phần khi hiểu rõ ranh giới nghiệp vụ (Domain Boundary) và gặp nỗi đau thật sự. Tách Microservices ngay ngày đầu khi sản phẩm chưa tìm ra Product-Market Fit sẽ khiến bạn đốt 70% thời gian vào YAML, mạng và sửa lỗi phân tán thay vì làm tính năng cho khách hàng.',
          'Bạn chỉ nên cân nhắc tách một module thành Microservice riêng khi thỏa mãn ít nhất một trong các điều kiện: (1) Tổ chức đã lớn (> 30–50 kỹ sư) và các team liên tục tắc nghẽn vì phải chờ nhau merge/deploy; (2) Một thành phần có nhu cầu phần cứng/scale cực kỳ khác biệt (VD: dịch vụ nén video cần GPU, dịch vụ tìm kiếm cần cực nhiều RAM trong khi phần còn lại rất nhẹ); hoặc (3) Yêu cầu cô lập bảo mật / tuân thủ pháp lý khắt khe (như phân vùng xử lý thẻ PCI-DSS).',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Bão thử lại (Retry Storm) — Thuốc chữa biến thành liều thuốc độc DDoS nội bộ!',
        scenario:
          'Chuỗi 3 service gọi nối tiếp nhau `Gateway → Order → Inventory → DB`. Cả 3 tầng đều đặt `Retry = 3 lần` khi thấy chậm/lỗi. Một lúc cao điểm, `Inventory` hơi quá tải nhẹ nên 15% request bị timeout.',
        impact:
          '1 request từ khách bị khuếch đại thành `3 × 3 × 3 = 27` request dội xuống `Inventory` — biến một cú lag nhỏ thành cơn sóng DDoS nội bộ đánh sập hoàn toàn dịch vụ đang hấp hối!',
        mitigation:
          'Chỉ đặt Retry ở **1 tầng hợp lý** (thường là tầng gần gốc lỗi hoặc tầng biên), áp dụng **Exponential Backoff + Full Jitter**, đặt **Retry Budget** (tối đa 10% tổng lưu lượng được phép retry) và kết hợp **Circuit Breaker**.',
      },
      {
        title: 'Bẫy Distributed Monolith (Khối đơn thể phân tán — Tệ nhất cả hai thế giới!)',
        scenario:
          'Công ty tách thành 18 Microservices nhưng tất cả cùng kết nối chung vào 1 Database lớn, dùng chung thư viện model nội bộ, và mỗi lần đổi 1 cột phải deploy đồng loạt cả 9 service cùng lúc mới chạy được.',
        impact:
          'Mất sạch sự đơn giản & tốc độ gọi RAM của Monolith, nhưng lại lãnh đủ 100% độ trễ mạng, lỗi phân tán và gánh nặng vận hành của Microservices!',
        mitigation:
          'Mỗi Microservice bắt buộc sở hữu **Database riêng** (Database-per-Service), chỉ giao tiếp qua Contract API / Event tương thích ngược và phải **deploy hoàn toàn độc lập**.',
      },
      {
        title: 'Timeout đặt ngược chiều (Inner Timeout dài hơn Outer Timeout)',
        scenario:
          'API Gateway đặt Timeout là `3 giây`, nhưng `Order Service` đặt Timeout gọi `Payment` là `15 giây`. Khi `Payment` chậm 10 giây, Gateway đã cắt kết nối trả lỗi `504` cho khách ở giây thứ 3.',
        impact:
          'Khách thấy báo lỗi nên bấm thanh toán lại, trong khi `Order` vẫn vô tư chờ tới giây thứ 10 và hoàn tất trừ tiền lần 1 → vừa lãng phí CPU xử lý công việc vô ích (Zombie Request), vừa có nguy cơ trừ tiền 2 lần!',
        mitigation:
          'Truyền **Deadline / Remaining Timeout Budget** qua header (như `grpc-timeout`) để các dịch vụ phía sau tự hủy ngay (Context Cancellation) khi thời gian tổng của request đã hết.',
      },
      {
        title: 'Sốc tải khi Circuit Breaker vừa đóng lại (Thundering Herd after Recovery)',
        scenario:
          'Sau 30 giây ở trạng thái `OPEN`, nếu một Circuit Breaker ngây thơ mở toang 100% lưu lượng (5.000 req/s) ngay lập tức vào một dịch vụ vừa khởi động lại (cache còn lạnh, JVM chưa warm-up)...',
        impact:
          'Dịch vụ vừa sống dậy lập tức ngộp thở và chết lại ngay trong 2 giây, tạo vòng lặp bật/tắt liên tục (**Flapping**)!',
        mitigation:
          'Dùng trạng thái **`Half-Open`** chỉ thả thử 3–5 request thăm dò (hoặc nâng dần lưu lượng từ từ 5% → 25% → 100% — Slow Start / Warm-up).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Chọn kiến trúc cho sản phẩm mới (startup 6 kỹ sư)',
        junior:
          'Lập tức dựng 12 Microservices chạy trên Kubernetes + Kafka + Istio Service Mesh vì thấy "các công ty Big Tech đều làm thế".',
        senior:
          'Xây **Modular Monolith** (chia ranh giới module rõ ràng trong 1 codebase & 1 pipeline CI/CD gọn nhẹ) để ra sản phẩm nhanh gấp 4 lần. Chỉ tách 1 module ra Microservice khi xuất hiện nút cổ chai thực sự về scale hoặc quy mô đội ngũ.',
      },
      {
        topic: 'Viết code gọi HTTP/gRPC sang service nội bộ khác',
        junior:
          'Dùng `fetch("http://shipping-svc/fee")` với thiết lập mặc định: không Timeout, không giới hạn Connection Pool, không Circuit Breaker và không Fallback.',
        senior:
          'Luôn khai báo tường minh **Connect Timeout** (500 ms) + **Read Timeout** (1.500 ms), tách **Bulkhead Pool**, bọc **Circuit Breaker + Fallback** và gắn **Correlation ID / Trace ID** để truy vết xuyên suốt chuỗi gọi.',
      },
      {
        topic: 'Khi cần gửi Email, tích điểm và ghi Log phân tích sau khi khách đặt hàng',
        junior:
          'Gọi đồng bộ tuần tự từng dịch vụ `await email(); await loyalty(); await analytics();` ngay trong API Đặt hàng khiến khách chờ 3 giây và 1 dịch vụ phụ chết là khách mất đơn.',
        senior:
          'Phân rạch ròi **Critical Path** (giữ Sync: giữ kho, trừ tiền) và **Non-Critical Path** (chuyển sang Async Event qua Message Queue: email, tích điểm, thống kê) để cắt đứt sự phụ thuộc.',
      },
      {
        topic: 'Thấy API gọi sang service B hay bị timeout lúc cao điểm',
        junior:
          'Vội tăng `retry = 5` lần liên tiếp ngay lập tức mà không có độ trễ nghỉ, vô tình châm ngòi cho cơn bão Retry Storm đánh sập luôn service B.',
        senior:
          'Kiểm tra xem gốc rễ do thiếu tài nguyên hay khóa DB ở B, giữ Retry tối đa 1–2 lần kèm **Exponential Backoff + Full Jitter**, đặt **Retry Budget** và kích hoạt **Circuit Breaker** bảo vệ cả hai đầu.',
      },
    ],
    myths: [
      {
        myth: 'Microservices luôn chạy nhanh hơn và chịu tải tốt hơn Monolith.',
        truth:
          'Về **độ trễ của 1 request đơn lẻ**, Monolith luôn nhanh hơn vì gọi trong RAM! Microservices chỉ giúp **scale chọn lọc từng phần nóng** và **mở rộng số lượng team deploy độc lập**, phải trả giá bằng độ trễ mạng, chi phí serialize và độ phức tạp vận hành rất cao.',
      },
      {
        myth: 'Mạng nội bộ giữa các server trong cùng Data Center thì không bao giờ rớt gói hay chậm.',
        truth:
          'Đây chính là Ngộ nhận #1 và #2! Trong trung tâm dữ liệu thật vẫn xảy ra tắc nghẽn switch, lỗi card mạng, Garbage Collection pause 2 giây trên JVM hay sự cố hạ tầng 1 Availability Zone — mọi lời gọi nội bộ đều phải phòng thủ như gọi ra Internet.',
      },
      {
        myth: 'Đã có Circuit Breaker thì không cần đặt Timeout nữa.',
        truth:
          'Sai hoàn toàn! Circuit Breaker cần biết khi nào một lời gọi bị coi là "thất bại" để đếm tỉ lệ lỗi. Nếu không có **Timeout**, lời gọi bị treo vĩnh viễn không bao giờ kết thúc để báo lỗi cho Circuit Breaker kích hoạt mở mạch!',
      },
      {
        myth: 'Tách code ra nhiều repo là đã thành Microservices chuẩn.',
        truth:
          'Nếu 10 repo đó vẫn dùng chung 1 Database và phải deploy cùng một lúc thì đó chỉ là **Distributed Monolith** — gánh chịu mọi nhược điểm của cả hai thế giới mà không có lợi ích nào.',
      },
    ],
    references: [
      { label: 'Martin Fowler — MonolithFirst', url: 'https://martinfowler.com/bliki/MonolithFirst.html' },
      { label: 'Martin Fowler — CircuitBreaker Pattern', url: 'https://martinfowler.com/bliki/CircuitBreaker.html' },
      {
        label: 'AWS Builders\' Library — Timeouts, retries, and backoff with jitter',
        url: 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/',
      },
      {
        label: 'Prime Video Tech — Scaling up the Prime Video audio/video monitoring service (Monolith Case Study)',
        url: 'https://www.primevideotech.com/video-streaming/scaling-up-the-prime-video-audio-video-monitoring-service-and-reducing-costs-by-90-percent',
      },
    ],
  },
  realWorld: [
    {
      app: 'Amazon Prime Video (2023)',
      tag: 'Bài học Modular Monolith kinh điển',
      title: 'Gộp từ Serverless Microservices quay lại Modular Monolith — giảm ngay 90% chi phí hạ tầng!',
      story:
        'Đội ngũ giám sát chất lượng hình ảnh/âm thanh của Amazon Prime Video ban đầu thiết kế hệ thống dạng phân tán nhiều bước bằng AWS Step Functions + Lambda + S3 trung gian. Khi lưu lượng tăng mạnh, chi phí truyền dữ liệu qua lại giữa các bước (Ngộ nhận #7: Chi phí vận chuyển bằng 0!) và giới hạn gọi API tăng vọt. Họ quyết định gộp toàn bộ luồng xử lý đó vào **một tiến trình Modular Monolith duy nhất** truyền khung hình trực tiếp trong bộ nhớ RAM: kết quả chi phí hạ tầng giảm hơn **90%** và khả năng chịu tải tăng gấp nhiều lần!',
      takeaway:
        'Kiến trúc tốt nhất không phải kiến trúc nhiều Microservices nhất, mà là kiến trúc phù hợp nhất với bài toán độ trễ, dữ liệu và chi phí thực tế.',
    },
    {
      app: 'Amazon & Netflix (Hystrix / Resilience4j)',
      tag: 'Cô lập lỗi & Graceful Degradation',
      title: 'Chiếc nút "Mua ngay" không bao giờ được chết chỉ vì mục "Gợi ý sản phẩm" gặp lỗi',
      story:
        'Một trang sản phẩm của Amazon hay màn hình chính Netflix gọi hàng chục dịch vụ vệ tinh (gợi ý AI, lịch sử xem, bình luận, mã khuyến mãi). Họ phân loại cứng thành dịch vụ **Critical (Sống còn)** và **Non-Critical (Phụ trợ)**, đặt **Bulkhead & Circuit Breaker** độc lập cho từng nhánh. Nếu hệ thống gợi ý AI bị treo, cầu dao ngắt mạch chỉ sau vài trăm mili-giây và trả về danh sách sản phẩm phổ biến lưu sẵn trong Cache (**Graceful Degradation**) — doanh thu đặt hàng vẫn chảy đều 100%!',
      takeaway:
        'Hệ thống kiên cường không phải hệ thống không bao giờ hỏng, mà là hệ thống biết **cô lập chỗ hỏng** và hạ cấp duyên dáng để phần sống còn tiếp tục chạy.',
    },
    {
      app: 'Shopee / Grab (Giờ cao điểm Flash Sale & Giờ tan tầm)',
      tag: 'Chống Cascading Failure & Retry Storm',
      title: 'Cắt dịch vụ phụ và áp dụng Retry Budget để cứu luồng Đặt xe / Thanh toán',
      story:
        'Vào khung giờ 00:00 Flash Sale Shopee hoặc 17:30 trời mưa đặt xe Grab, tải hệ thống tăng gấp 10–20 lần. Các kỹ sư áp dụng cơ chế **Load Shedding** (từ chối bớt yêu cầu ưu tiên thấp), đặt **Timeout Budget** chặt xuyên suốt API Gateway xuống các dịch vụ gRPC lõi và giới hạn **Retry Budget ≤ 10%** để ngay cả khi một cụm dịch vụ phụ (như hiển thị điểm thưởng hay lịch sử chuyến đi cũ) chậm đi, nó tuyệt đối không thể kích hoạt bão retry làm nghẽn luồng tìm tài xế hoặc chốt đơn.',
      takeaway:
        'Biết chủ động hy sinh tính năng phụ lúc cao điểm là kỹ năng sống còn giúp bảo vệ doanh thu cốt lõi.',
    },
  ],
  lab: {
    summary:
      'Thực hành ngay trong Windows PowerShell với `node` và `curl.exe` để tự tay kiểm chứng: (1) Vòng đời `CLOSED → OPEN → HALF-OPEN → CLOSED` của Circuit Breaker, (2) Cơ chế Timeout chặt chống treo luồng, (3) Công thức Exponential Backoff + Full Jitter chống Retry Storm — và đừng quên kéo thanh trượt trong **Circuit Breaker Simulator** ngay bên trên!',
    tools: ['Windows PowerShell', 'Node.js', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Mô phỏng đầy đủ 3 trạng thái CLOSED → OPEN → HALF-OPEN → CLOSED',
        instruction:
          'Mở Windows PowerShell và chạy đoạn script Node.js sau. Quan sát: sau 3 lỗi liên tiếp, cầu dao nhảy sang `OPEN` và trả `FALLBACK (1ms)` ở lần 4; sau thời gian cooldown, nó chuyển sang `HALF-OPEN` thả 1 request thăm dò thành công rồi đóng mạch `CLOSED` trở lại!',
        command:
          'node -e "let fails=0,state=\'CLOSED\';const call=(ok)=>{if(state===\'OPEN\')return \'FALLBACK (1ms) [OPEN]\';if(!ok){fails++;if(fails>=3)state=\'OPEN\';return \'ERR [\'+state+\']\';}fails=0;state=\'CLOSED\';return \'OK [CLOSED]\';};console.log([false,false,false,false].map(call));state=\'HALF-OPEN\';console.log(\'Cooldown xong ->\',call(true));"',
        expectedOutput:
          "[ 'ERR [CLOSED]', 'ERR [CLOSED]', 'ERR [OPEN]', 'FALLBACK (1ms) [OPEN]' ]\nCooldown xong -> OK [CLOSED]",
        tip: 'Chú ý lần gọi thứ 4: hàm KHÔNG hề đụng tới dịch vụ lỗi nữa mà trả Fallback ngay trong 1 ms!',
      },
      {
        title: 'Bước 2: Kiểm chứng lá chắn Timeout chặt bằng curl.exe `--max-time`',
        instruction:
          'Giả lập một Microservice downstream đang bị treo 5 giây (`/delay/5`), nhưng phía gọi đặt cứng Read Timeout là `2 giây` bằng `curl.exe` để giải phóng ngay Worker Thread thay vì chờ chết.',
        command: 'curl.exe -s -w "HTTP:%{http_code} Time:%{time_total}s\\n" --max-time 2 https://httpbin.org/delay/5',
        expectedOutput:
          'HTTP:000 Time:2.012450s\ncurl: (28) Operation timed out after 2008 milliseconds with 0 bytes received',
        tip: 'Trên Windows PowerShell luôn gõ `curl.exe` (có đuôi `.exe`), không gõ `curl` trần vì `curl` là alias của `Invoke-WebRequest`!',
      },
      {
        title: 'Bước 3: So sánh Exponential Backoff có và không có Full Jitter',
        instruction:
          'Chạy script Node.js sau để mô phỏng 4 máy client cùng gặp lỗi ở giây 0: nếu chỉ dùng Exponential Backoff thuần, cả 4 máy sẽ lại dội request vào đúng cùng tích tắc; khi thêm **Full Jitter**, thời gian chờ được trải đều ngẫu nhiên giúp dịch vụ đích dễ thở hơn hẳn.',
        command:
          'node -e "const base=200;for(let attempt=1;attempt<=3;attempt++){const raw=base*(2**(attempt-1));const jitters=[1,2,3,4].map(()=>Math.round(Math.random()*raw)+\'ms\');console.log(\'Lan\',attempt,\'| Khong Jitter:\',raw+\'ms\',\'| Full Jitter (4 client):\',jitters.join(\', \'));}"',
        expectedOutput:
          'Lan 1 | Khong Jitter: 200ms | Full Jitter (4 client): 48ms, 173ms, 95ms, 191ms\nLan 2 | Khong Jitter: 400ms | Full Jitter (4 client): 312ms, 84ms, 260ms, 155ms\nLan 3 | Khong Jitter: 800ms | Full Jitter (4 client): 620ms, 140ms, 495ms, 718ms',
      },
      {
        title: 'Bước 4: Tính độ sẵn sàng (Availability) của chuỗi Microservices gọi đồng bộ',
        instruction:
          'Dùng Node.js tính thử độ sẵn sàng tổng thể và số giờ gián đoạn/năm khi bạn nối tiếp 1, 4, và 10 Microservices đồng bộ (mỗi dịch vụ đạt chuẩn 99.5% uptime).',
        command:
          'node -e "for(const n of [1,4,10]){const av=0.995**n;const downHrs=((1-av)*8760).toFixed(1);console.log(n+\' services Sync -> Availability:\',(av*100).toFixed(2)+\'%\',\'| Downtime/nam:\',downHrs+\' gio\');}"',
        expectedOutput:
          '1 services Sync -> Availability: 99.50% | Downtime/nam: 43.8 gio\n4 services Sync -> Availability: 98.01% | Downtime/nam: 173.9 gio\n10 services Sync -> Availability: 95.11% | Downtime/nam: 428.3 gio',
        tip: 'Nhìn con số 10 services nối tiếp: uptime rớt từ 99.5% xuống 95.1% (chết 428 giờ/năm)! Đó là lý do các hệ thống lớn luôn cắt chuỗi Sync dài bằng Async Queue & Fallback.',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong một chuỗi gọi đồng bộ gồm 5 Microservices nối tiếp, chỉ cần 1 dịch vụ có độ trễ P99 là 800 ms thì tỉ lệ request của khách bị chậm sẽ cao hơn 1% rất nhiều?',
      'Sự khác biệt cốt lõi giữa **Bulkhead** và **Circuit Breaker** là gì? Tại sao trên Production nên dùng đồng thời cả hai?',
      'Nếu bạn là Tech Lead của một team 8 người làm ứng dụng đặt lịch khám bệnh mới ra mắt, bạn sẽ chọn Modular Monolith hay Microservices? Nêu 3 tiêu chí cụ thể để sau này biết lúc nào nên tách 1 module ra riêng.',
      'Tại sao khi gọi dịch vụ `Payment` bị timeout (không biết tiền đã trừ hay chưa), bạn KHÔNG được phép tự động Retry mù quáng nếu chưa có cơ chế gì đi kèm?',
    ],
  },
  quiz: [
    {
      id: 'm8-01-q1',
      kind: 'single',
      prompt: 'Sự khác biệt bản chất nhất về mặt giao tiếp giữa **Modular Monolith** và **Microservices** là gì?',
      options: [
        'Monolith gọi hàm trực tiếp trong RAM; Microservices gọi qua mạng nên có độ trễ, serialize và Partial Failure',
        'Modular Monolith không thể đóng gói chạy trên Docker hay Kubernetes, còn Microservices được thiết kế riêng cho container',
        'Monolith phải dùng duy nhất một cơ sở dữ liệu SQL, còn Microservices bắt buộc chuyển toàn bộ dữ liệu sang NoSQL',
        'Microservices luôn có độ trễ cho mỗi request thấp hơn Monolith vì mỗi dịch vụ được chạy trên máy chủ riêng biệt',
      ],
      correctIndex: 0,
      explanation:
        'Mọi thử thách lớn nhất của Microservices (độ trễ mạng, Service Discovery, Cascading Failure, Distributed Transaction) đều xuất phát từ việc biến lời gọi hàm nội RAM thành cuộc gọi qua mạng.',
    },
    {
      id: 'm8-01-q2',
      kind: 'single',
      prompt: 'Điều nào sau đây thuộc **8 ngộ nhận kinh điển về hệ phân tán** (Fallacies of Distributed Computing)?',
      options: [
        'Cho rằng mạng giữa các máy chủ trong trung tâm dữ liệu vẫn có thể mất gói và phát sinh độ trễ bất thường',
        'Yêu cầu bật mã hóa mTLS và xác thực danh tính dịch vụ ngay cả bên trong mạng nội bộ của Data Center',
        'Tin rằng mạng nội bộ luôn tin cậy, độ trễ bằng 0 và địa chỉ IP máy chủ không bao giờ thay đổi',
        'Luôn đặt Connect Timeout, Read Timeout và cơ chế Health Check cho mọi lời gọi qua mạng nội bộ',
      ],
      correctIndex: 2,
      explanation:
        'Ngộ nhận #1 (Network is reliable), #2 (Latency is zero) và #5 (Topology doesn\'t change) là 3 cái bẫy phổ biến nhất khiến lập trình viên quên đặt Timeout, Circuit Breaker và Service Discovery.',
    },
    {
      id: 'm8-01-q3',
      kind: 'incident',
      context:
        'Dịch vụ `Loyalty` (tích điểm thành viên) gặp lỗi khóa bảng Database nên mỗi request bị treo 40 giây mới trả lời. `Order Service` gọi đồng bộ sang `Loyalty` mà không đặt Timeout cũng không có Bulkhead hay Circuit Breaker. Chỉ sau 90 giây, toàn bộ website báo lỗi `503` không ai đặt được đơn hàng nữa!',
      prompt: 'Hiện tượng sập dây chuyền này gọi là gì và cách khắc phục triệt để nhất về mặt kiến trúc là gì?',
      options: [
        'Retry Storm nội bộ → tăng kích thước Thread Pool của `Order Service` lên gấp 5 lần và tăng timeout Nginx lên 60s',
        'Distributed Monolith → gộp bảng dữ liệu của `Loyalty` vào chung PostgreSQL với `Order` để chạy SQL JOIN',
        'Cache Stampede → bổ sung Redis Cache có Random Jitter đứng trước toàn bộ lệnh ghi điểm của `Loyalty`',
        'Cascading Failure → chuyển `Loyalty` sang Async Queue, hoặc bọc Timeout, Bulkhead và Circuit Breaker',
      ],
      correctIndex: 3,
      explanation:
        'Dịch vụ phụ bị chậm đã giữ cứng toàn bộ Thread Pool của `Order Service` gây sập lan (Cascading Failure). Vì tích điểm là tác vụ phụ trợ không cần chặn khách chờ, chuyển sang Async Queue (hoặc đặt Timeout + Circuit Breaker) sẽ bảo vệ tuyệt đối luồng đặt hàng.',
    },
    {
      id: 'm8-01-q4',
      kind: 'single',
      prompt: 'Trong mẫu **Circuit Breaker**, vai trò sống còn của trạng thái **`Half-Open`** là gì?',
      options: [
        'Duy trì chuyển đúng 50% lưu lượng sang dịch vụ đích và trả Fallback cho 50% còn lại trong suốt thời gian sự cố',
        'Sau thời gian Cooldown, thả thử một số ít request thăm dò để kiểm tra dịch vụ đích đã hồi phục chưa',
        'Tự động kích hoạt Retry liên tục không nghỉ cho tới khi dịch vụ đích trả mã HTTP `200 OK` rồi mới mở lưu lượng',
        'Giới hạn băng thông của từng request xuống một nửa kích thước ban đầu để giảm tải CPU cho dịch vụ đích',
      ],
      correctIndex: 1,
      explanation:
        'Nếu không có `Half-Open`, cầu dao ở trạng thái `OPEN` sẽ ngắt vĩnh viễn hoặc xả ào ạt 100% traffic đánh gục ngay dịch vụ vừa mới khởi động lại (Thundering Herd).',
    },
    {
      id: 'm8-01-q5',
      kind: 'incident',
      context:
        'Hệ thống có chuỗi gọi đồng bộ `API Gateway → Order → Inventory → Warehouse`. Cả 4 tầng đều cấu hình tự động Retry 3 lần ngay lập tức khi gặp lỗi timeout. Một buổi tối `Warehouse` bị chậm nhẹ do chạy job sao lưu DB; lập tức lượng CPU của `Warehouse` nhảy vọt lên 100% và chết cứng dù lưu lượng khách truy cập thực tế không hề tăng!',
      prompt: 'Nguyên nhân trực tiếp đánh sập `Warehouse` là gì và cần sửa cấu hình Retry ra sao?',
      options: [
        'Retry Storm khuếch đại lưu lượng theo hàm mũ → chỉ Retry ở 1 tầng kèm Backoff + Full Jitter và Retry Budget',
        'Timeout ngược chiều giữa Gateway và `Warehouse` → tăng số lần Retry lên 5 ở riêng tầng Gateway và tắt timeout phía trong',
        'Rò rỉ kết nối TCP do thiếu `keepalive` → nâng `max_connections` của `Warehouse` gấp 10 lần và giữ nguyên Retry đa tầng',
        'Khóa bảng do chạy sao lưu DB → đổi định dạng giao tiếp từ REST/JSON sang gRPC để tự động loại bỏ lỗi timeout',
      ],
      correctIndex: 0,
      explanation:
        'Retry chồng tầng khuếch đại lưu lượng theo hàm mũ ngay lúc dịch vụ yếu nhất, biến một cú lag nhỏ thành cơn sóng DDoS nội bộ. Cần giới hạn 1 tầng Retry + Backoff có Jitter + Retry Budget.',
    },
    {
      id: 'm8-01-q6',
      kind: 'single',
      prompt: 'Mô hình **Bulkhead (Vách ngăn khoang tàu)** bảo vệ một Microservice theo cơ chế nào?',
      options: [
        'Tự động ngắt mạch ngay lập tức sau 3 lỗi liên tiếp để trả kết quả Fallback trong 1 ms mà không gọi sang dịch vụ downstream',
        'Chặn các địa chỉ IP gửi quá giới hạn yêu cầu tại tầng biên trước khi lưu lượng đi vào cụm Microservices bên trong',
        'Tách riêng Thread/Connection Pool cho từng downstream để lỗi ở 1 dịch vụ không ăn cạn tài nguyên luồng khác',
        'Tự động nén và ghép nhiều yêu cầu HTTP nhỏ vào chung một kết nối TCP duy nhất nhằm tiết kiệm bộ nhớ máy chủ',
      ],
      correctIndex: 2,
      explanation:
        'Giống tàu thủy chia nhiều khoang kín nước, Bulkhead ngăn một dịch vụ phụ bị treo chiếm hết toàn bộ kết nối / thread của ứng dụng, giúp các tính năng cốt lõi khác vẫn vận hành bình thường.',
    },
  ],
  interview: [
    {
      question: 'Giải thích sự phối hợp giữa **Timeout, Bulkhead và Circuit Breaker** khi một Microservice gọi sang dịch vụ downstream đang bị chậm.',
      answer:
        'Ba cơ chế này bảo vệ theo 3 lớp bổ trợ nhau: (1) **Bulkhead** chia riêng Connection/Thread Pool cho từng downstream, đảm bảo dịch vụ chậm chỉ chiếm tối đa hạn mức nhỏ (VD: 20/200 kết nối) mà không làm chết lây các luồng khác; (2) **Timeout** cắt đứt các lời gọi treo sau ngưỡng ngắn (VD: 1.5s) để trả lại kết nối về pool và ghi nhận đó là một lỗi; (3) **Circuit Breaker** theo dõi chuỗi lỗi do Timeout/5xx báo về — khi vượt ngưỡng sẽ nhảy sang `OPEN`, chặn gọi ngay trong 1 ms (Fail-Fast) và trả Fallback, rồi tự thăm dò hồi phục qua `HALF-OPEN`.',
    },
    {
      question: 'Thế nào là **Distributed Monolith** và làm sao nhận biết một hệ thống đang mắc phải cái bẫy này?',
      answer:
        'Distributed Monolith là hệ thống bị chia nhỏ về mặt triển khai thành nhiều dịch vụ/repo nhưng vẫn **ghép nối cực chặt về mặt dữ liệu và vòng đời triển khai**. Ba dấu hiệu nhận biết rõ nhất: (1) Nhiều Microservices cùng truy cập đọc/ghi trực tiếp vào chung các bảng của 1 Database; (2) Muốn ra 1 tính năng nhỏ phải phối hợp deploy đồng loạt 4–5 service cùng lúc theo đúng thứ tự; (3) Chuỗi gọi đồng bộ dài dằng dặc khiến 1 service lỗi là cả hệ thống sập theo. Nó tệ hơn cả Monolith thuần vì vừa chậm vừa khó vận hành.',
    },
    {
      question: 'Khi nào một đội ngũ nên chọn **gRPC** thay cho **REST/JSON** trong giao tiếp nội bộ giữa các Microservices?',
      answer:
        'Nên chọn **gRPC** cho giao tiếp Backend ↔ Backend nội bộ có lưu lượng lớn, yêu cầu độ trễ cực thấp hoặc môi trường đa ngôn ngữ (Go, Java, Node.js, Python): gRPC chạy trên **HTTP/2** (multiplexing nhiều request trên 1 kết nối TCP, hỗ trợ streaming 2 chiều) và dùng định dạng nhị phân **Protocol Buffers** nhỏ gọn, serialize nhanh hơn JSON 5–10 lần kèm hợp đồng kiểu dữ liệu nghiêm ngặt (`.proto`). Ngược lại, **REST/JSON** vẫn phù hợp hơn cho API công khai ra trình duyệt/bên thứ 3 nhờ tính phổ biến và dễ debug bằng mắt thường.',
    },
  ],
  deliverable: {
    title: 'Kiểm toán & gia cố kiến trúc cho luồng Đặt hàng gồm 4 Microservices chống Cascading Failure',
    brief:
      'Hiện tại `Order Service` đang gọi đồng bộ tuần tự (Sync HTTP, không Timeout, dùng chung 1 Connection Pool) tới 4 dịch vụ khi khách bấm Đặt hàng:\n1) `Inventory` (kiểm tra & giữ hàng trong kho)\n2) `Payment` (trừ tiền thẻ / ví điện tử)\n3) `Email` (tạo hóa đơn PDF & gửi email xác nhận)\n4) `Loyalty` (cộng điểm thưởng thành viên)\n\nHãy thiết kế lại luồng giao tiếp này: phân loại dịch vụ nào giữ **Sync** vs chuyển sang **Async**, đề xuất bộ cấu hình bảo vệ chi tiết (**Timeout, Bulkhead, Circuit Breaker + Fallback, Retry an toàn**) và cách giám sát khi cầu dao mở.',
    rubric: [
      '30% Phân loại chính xác: `Inventory` & `Payment` giữ Sync (Critical Path cần kết quả tức thì); `Email` & `Loyalty` chuyển sang Async qua Message Queue (Non-Critical Path, không chặn khách chờ)',
      '25% Thiết lập hợp lý Timeout cụ thể (Connect + Read Timeout, đảm bảo Timeout Budget), Bulkhead tách riêng Connection Pool cho `Inventory` và `Payment`',
      '25% Cấu hình Circuit Breaker đầy đủ 3 trạng thái (`Closed → Open → Half-Open`) kèm phương án Fallback thực tế (VD: chuyển COD hoặc báo bảo trì cổng thanh toán)',
      '20% Nêu rõ nguyên tắc Retry an toàn (chỉ 1 tầng, Exponential Backoff + Jitter, bắt buộc `Idempotency-Key` chống trừ tiền 2 lần) và bắn cảnh báo SRE khi cầu dao `OPEN`',
    ],
    sampleSolution:
      '- **1) Tách Critical Path (Sync) vs Non-Critical Path (Async):**\n  - **Giữ Sync (cần kết quả ngay):** `Inventory` (giữ chỗ tồn kho chống bán vượt số lượng) và `Payment` (xác nhận giao dịch thành công).\n  - **Chuyển Async (đẩy sự kiện `OrderPaid` vào Message Queue):** `Email` và `Loyalty`. Nhờ đó, dù máy chủ SMTP hay dịch vụ tích điểm sập 2 tiếng, khách vẫn đặt hàng thành công trong ~250 ms; email và điểm thưởng sẽ tự xử lý bù khi chúng hồi phục!\n- **2) Bộ lá chắn cho các lời gọi Sync:**\n  - **Timeout chặt & Timeout Budget:** API Gateway đặt tổng timeout `8s`; `Inventory` đặt `Connect 300ms / Read 1.000ms`; `Payment` đặt `Connect 500ms / Read 4.000ms` (luôn nhỏ hơn tổng timeout phía ngoài).\n  - **Bulkhead:** Tách 2 HTTP/gRPC Connection Pool độc lập: `Inventory Pool (max 60 conn)` và `Payment Pool (max 100 conn)` để sự chậm trễ ở một bên không ăn cạn kết nối của bên kia.\n  - **Circuit Breaker:** Cửa sổ trượt 20 request gần nhất; nếu tỉ lệ lỗi > 50% → chuyển `OPEN` trong `30s`, trả **Fallback** ngay trong 1 ms (VD: khi cổng thẻ lỗi thì gợi ý khách thanh toán COD / ví dự phòng thay vì treo màn hình). Sau 30s chuyển `HALF-OPEN` thả 3 request thăm dò.\n- **3) Retry an toàn & Giám sát:**\n  - Mọi lời gọi sang `Payment` bắt buộc đính kèm `Idempotency-Key: order_id` trước khi cho phép Retry (tối đa 1–2 lần với Exponential Backoff + Full Jitter) để tuyệt đối không trừ tiền khách 2 lần.\n  - Bắn **Alert mức High** ngay lập tức lên Slack/PagerDuty khi Circuit Breaker nhảy sang `OPEN` để SRE xử lý gốc rễ, không để hệ thống chạy Fallback âm thầm quá lâu.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Nếu hệ thống đã tách sang Microservices với Database-per-Service, làm sao `Order Service` vẫn hiển thị được tên khách hàng và địa chỉ giao hàng mà không cần gọi đồng bộ sang `User Service` trong mỗi request đọc danh sách đơn?',
      expectedPoints:
        'Áp dụng **Data Snapshot / Denormalization** (lưu bản sao bất biến tên & địa chỉ giao hàng tại thời điểm đặt đơn ngay trong bảng `orders` — vừa nhanh, vừa đúng nghiệp vụ lịch sử dù sau này khách đổi địa chỉ) hoặc dùng **CQRS / Event-Carried State Transfer** đồng bộ dữ liệu đọc cục bộ kèm Cache có TTL thay vì tạo chuỗi gọi Sync nặng nề.',
    },
    {
      role: 'Security Lead',
      question:
        'Ngộ nhận #4 nói rằng "Mạng nội bộ không bao giờ an toàn". Khi `Order Service` gọi gRPC sang `Payment Service` bên trong cùng cụm Kubernetes, làm sao ngăn một Pod bị hack khác (như `Blog Service`) giả mạo gọi trái phép vào `Payment Service`?',
      expectedPoints:
        'Áp dụng kiến trúc **Zero-Trust nội bộ**: (1) Bật **mTLS** (Mutual TLS, VD qua Istio/Linkerd Service Mesh) để mã hóa đường truyền và xác thực danh tính mật mã của cả hai đầu bằng chứng chỉ SPIFFE; (2) Thiết lập **Service-to-Service Authorization Policy** (Allowlist) chỉ cho phép duy nhất danh tính `order-svc` được gọi endpoint `/Charge` của `payment-svc`, kết hợp Kubernetes NetworkPolicy chặn lưu lượng ngang trái phép.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Nếu một Circuit Breaker đang ở trạng thái `OPEN` và hệ thống đang trả Fallback mượt mà cho người dùng, liệu Monitoring có cần gọi điện đánh thức kỹ sư trực lúc 3 giờ sáng không?',
      expectedPoints:
        'Phải phân theo mức độ nghiêm trọng của dịch vụ bị ngắt! Nếu `OPEN` xảy ra ở dịch vụ **Critical** (như cổng `Payment` phải Fallback sang lỗi/COD gây giảm tỉ lệ chuyển đổi doanh thu) → **BẮT BUỘC bắn Page đánh thức ngay lập tức**. Nếu `OPEN` ở dịch vụ **Non-Critical** (như gợi ý sản phẩm AI đã có Fallback Cache tốt) → gửi cảnh báo mức Warning (ticket/Slack) để xử lý trong giờ hành chính, tránh gây mệt mỏi cảnh báo (Alert Fatigue) nhưng vẫn tuyệt đối không im lặng bỏ qua!',
    },
  ],
};

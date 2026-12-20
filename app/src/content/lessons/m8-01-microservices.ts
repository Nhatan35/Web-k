import type { Lesson } from '../../types';

export const m8_01_microservices: Lesson = {
  slug: 'm8-01-microservices',
  module: 8,
  order: 1,
  code: '8.1',
  simulator: 'circuit-breaker',
  title: 'Monolith & Microservices giao tiếp',
  subtitle: 'Hiểu rạch ròi gọi đồng bộ vs bất đồng bộ giữa các dịch vụ, 8 ngộ nhận kinh điển về hệ phân tán, hiệu ứng domino Cascading Failure và cách chặn đứng bằng Circuit Breaker.',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Phân biệt bản chất Modular Monolith (gọi hàm trong RAM) vs Microservices (gọi qua mạng HTTP/gRPC/Queue)',
    'Nắm vững 8 ngộ nhận về hệ thống phân tán (Fallacies of Distributed Computing) — đặc biệt là mạng không tin cậy và có độ trễ',
    'Giải thích cơ chế lỗi dây chuyền (Cascading Failure) khi 1 dịch vụ phụ bị chậm làm cạn kiệt Thread Pool toàn hệ thống',
    'Thiết kế lá chắn Circuit Breaker (Closed → Open → Half-Open), Timeout và Bulkhead bảo vệ Backend ↔ Backend',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client (Khách hàng)', sublabel: 'POST /checkout', x: 115, y: 230 },
    { id: 'order', kind: 'server', label: 'Order Service', sublabel: 'Circuit Breaker + Timeout', x: 370, y: 230 },
    { id: 'pay', kind: 'server', label: 'Payment Service', sublabel: 'Đồng bộ (gRPC/REST)', x: 660, y: 120 },
    { id: 'ship', kind: 'server', label: 'Shipping Service', sublabel: 'Đang treo 30s! (Chậm)', x: 660, y: 345 },
    { id: 'queue', kind: 'queue', label: 'Message Queue', sublabel: 'Giao tiếp bất đồng bộ', x: 865, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'order', label: 'Đặt hàng' },
    { from: 'order', to: 'pay', label: '1. Trừ tiền (Sync)' },
    { from: 'order', to: 'ship', label: '2. Tính phí ship (Sync rủi ro!)' },
    { from: 'order', to: 'queue', label: 'Hoặc đẩy sự kiện Async', dashed: true },
  ],
  steps: [
    {
      title: 'Monolith: Gọi hàm trong cùng 1 tiến trình RAM — nhanh 10 nano-giây và không bao giờ rớt mạng!',
      shortTitle: 'Monolith',
      phase: 'setup',
      body: 'Trong kiến trúc **Monolith** (tất cả chạy chung 1 khối), hàm `order.create()` gọi thẳng `payment.charge()` trong cùng bộ nhớ RAM: mất **~0.00001 ms**, truyền thẳng object không cần JSON/Protobuf, và chỉ có 1 ACID Transaction duy nhất trên 1 Database.',
      visibleNodes: ['client', 'order'],
      highlight: ['order'],
      packets: [
        { from: 'client', to: 'order', type: 'request', label: 'POST /checkout (gọi hàm nội RAM)' },
        { from: 'order', to: 'client', type: 'response', label: '200 OK (Đơn giản, cực nhanh!)' },
      ],
      metrics: { 'Tốc độ gọi nội bộ': '~10 nano-giây', 'Độ phức tạp mạng': 'Bằng 0' },
    },
    {
      title: 'Tách thành Microservices: Mỗi lời gọi hàm bỗng biến thành 1 cuộc gọi mạng đầy rủi ro!',
      shortTitle: 'Gọi qua mạng',
      phase: 'setup',
      body: 'Khi tổ chức lớn lên (50+ kỹ sư) và tách thành **Microservices** (`Order`, `Payment`, `Shipping` chạy ở các máy chủ riêng), lời gọi hàm trở thành **gọi qua mạng (REST/gRPC)** — chậm hơn hàng trăm nghìn lần, có thể bị mất gói, timeout hoặc dịch vụ bên kia sập bất thình lình!',
      visibleNodes: ['client', 'order', 'pay', 'ship'],
      highlight: ['order', 'pay', 'ship'],
      packets: [
        { from: 'client', to: 'order', type: 'request', label: 'POST /checkout' },
        { from: 'order', to: 'pay', type: 'request', label: 'gRPC Charge()' },
        { from: 'order', to: 'ship', type: 'request', label: 'HTTP GET /shipping-fee' },
      ],
      metrics: { 'Độ trễ mạng': '2–50 ms (chậm hơn 100.000×)', 'Lỗi một phần': 'Partial Failure luôn xảy ra' },
    },
    {
      title: 'Thảm họa Domino: Lỗi dây chuyền (Cascading Failure) khi 1 dịch vụ bị treo!',
      shortTitle: 'Domino Sập',
      phase: 'problem',
      body: 'Giả sử `Shipping Service` gặp lỗi DB nên mất **30 giây** mới trả lời. Nếu `Order Service` gọi đồng bộ mà **không đặt Timeout**: 200 thread của `Order` nhanh chóng bị giữ kẹt chờ `Shipping` → `Order` hết sạch thread → **khách không đặt được đơn dù Payment vẫn khỏe mạnh** → sập lan toàn bộ hệ thống!',
      visibleNodes: ['client', 'order', 'pay', 'ship'],
      highlight: ['order', 'ship'],
      packets: [
        { from: 'client', to: 'order', type: 'request', label: '500 khách cùng bấm Đặt hàng' },
        { from: 'order', to: 'ship', type: 'error', label: 'Treo chờ 30s → Kẹt hết 200 threads!' },
        { from: 'order', to: 'client', type: 'error', label: '503 Order sập lây theo Shipping!' },
      ],
      metrics: { 'Thread Pool Order': '200/200 bị khóa cứng', 'Thiệt hại': '1 service phụ đánh sập cả sàn' },
    },
    {
      title: 'Lá chắn #1: Timeout chặt + Circuit Breaker (Cầu dao ngắt mạch tự động)',
      shortTitle: 'Circuit Brk.',
      phase: 'solution',
      body: '**Circuit Breaker** hoạt động hệt cầu dao điện trong nhà: bình thường ở trạng thái **`Closed`** (cho đi qua). Khi thấy `Shipping` lỗi vượt ngưỡng (VD: >50% request lỗi trong 10s), cầu dao lập tức nhảy sang **`Open`**: chặn đứng mọi lời gọi sang `Shipping`, trả ngay phương án dự phòng (**Fallback**, VD phí ship mặc định 25k) trong **1 ms** thay vì chờ chết!',
      visibleNodes: ['client', 'order', 'ship'],
      highlight: ['order'],
      packets: [
        { from: 'client', to: 'order', type: 'request', label: 'POST /checkout' },
        { from: 'order', to: 'ship', type: 'lost', label: 'Cầu dao OPEN — Ngắt không gọi!' },
        { from: 'order', to: 'client', type: 'response', label: '200 OK (Fallback phí ship chuẩn)' },
      ],
      metrics: { 'Trạng thái': 'CLOSED → OPEN → HALF-OPEN', 'Thời gian phản hồi': '1 ms (Fail-Fast!)' },
    },
    {
      title: 'Phục hồi tự động: Trạng thái Half-Open & Tách luồng bất đồng bộ (Async)',
      shortTitle: 'Half-Open',
      phase: 'solution',
      body: 'Sau 30 giây nghỉ nguội, cầu dao tự chuyển sang **`Half-Open`**: thả thử 3 request thăm dò sang `Shipping`. Nếu cả 3 đều OK → đóng cầu dao lại (**`Closed`**) phục hồi bình thường! Song song đó, những việc không cần kết quả ngay (gửi email, tạo vận đơn, cộng điểm) hãy tách sang **giao tiếp bất đồng bộ qua Message Queue** để cắt đứt sự phụ thuộc trực tiếp!',
      visibleNodes: ['client', 'order', 'pay', 'ship', 'queue'],
      highlight: ['order', 'queue'],
      packets: [
        { from: 'order', to: 'ship', type: 'syn', label: 'Half-Open: Thử 3 req → OK!' },
        { from: 'order', to: 'queue', type: 'event', label: 'OrderCreated (Async không chờ)' },
        { from: 'order', to: 'client', type: 'response', label: 'Đặt hàng thành công tức thì!' },
      ],
      metrics: { 'Đồng bộ (Sync)': 'Chỉ cho việc cần kết quả ngay', 'Bất đồng bộ (Async)': 'Tách rời & chịu lỗi cực tốt' },
    },
    {
      title: 'Tổng kết: Đừng chạy theo Microservices khi chưa cần — và luôn thiết kế để chịu lỗi!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Nguyên tắc vàng của Martin Fowler: **Monolith First** (xây Modular Monolith sạch sẽ trước, chỉ tách Microservice khi quy mô team và yêu cầu scale thực sự đòi hỏi). Khi đã tách, mọi cuộc gọi Backend ↔ Backend đều bắt buộc có **Timeout, Retry (có giới hạn + Backoff), Circuit Breaker và Bulkhead**!',
      visibleNodes: ['client', 'order', 'pay', 'queue'],
      highlight: ['order', 'pay', 'queue'],
      packets: [
        { from: 'order', to: 'pay', type: 'request', label: 'Sync có Timeout + Circuit Breaker' },
        { from: 'order', to: 'queue', type: 'event', label: 'Async cho tác vụ phụ' },
      ],
      metrics: { 'Quy tắc': 'Design for Failure', 'Kiến trúc khởi đầu': 'Modular Monolith' },
    },
  ],
  theory: {
    intro:
      'Chuyển từ Monolith sang Microservices không tự nhiên làm phần mềm chạy nhanh hơn — ngược lại, nó đổi những lời gọi hàm đơn giản trong RAM lấy các cuộc gọi mạng phức tạp xuyên qua hàng loạt nút trung gian. Hiểu rõ quy luật khắc nghiệt của **hệ thống phân tán** là ranh giới giữa kỹ sư bình thường và kiến trúc sư hệ thống.',
    beginnerAnalogy: {
      headline: 'Monolith là "Quán ăn gia đình 1 căn bếp", còn Microservices là "Chuỗi nhà hàng có bếp trung tâm & shipper riêng" — và Circuit Breaker chính là "Cầu dao chống cháy cả tòa nhà"!',
      story:
        '- **Monolith**: Bếp trưởng, phụ bếp, thu ngân cùng đứng trong **1 gian phòng** — hô 1 tiếng là truyền đĩa ngay lập tức (nhanh, ít sai sót). Nhưng khi quán đông lên 100 đầu bếp, mọi người va vào nhau không cựa quậy nổi!\n- **Microservices**: Tách riêng Bếp phở, Quầy nước, Bộ phận giao hàng sang các phòng độc lập. Mỗi phòng tự tuyển người, tự mở rộng khi đông khách — nhưng giờ phải gọi bộ đàm / chuyển khay qua hành lang (**gọi qua mạng**): bộ đàm có thể nhiễu sóng, người giao khay có thể kẹt thang máy!\n- **Cascading Failure (Domino)**: Một hôm quầy tráng miệng bị hỏng máy làm kem mất 30 phút. Nếu tất cả phục vụ bàn chính đều đứng chôn chân trước quầy kem chờ đợi không chịu phục vụ món phở → toàn bộ nhà hàng đứng hình!\n- **Circuit Breaker (Cầu dao)**: Quản lý thấy quầy kem trục trặc quá 5 đơn liên tiếp liền treo ngay biển *"Tạm ngừng kem 15 phút, tặng trái cây thay thế"* (**Open + Fallback**). Khách ăn phở vẫn ra món vèo vèo không ai bị ảnh hưởng!',
      mapping: [
        { realLife: 'Đầu bếp hô trực tiếp với phụ bếp trong 1 phòng', techConcept: 'In-process Call (Monolith)', meaning: 'Gọi hàm trong RAM: siêu nhanh, không bao giờ rớt mạng.' },
        { realLife: 'Gọi bộ đàm chờ phòng khác trả lời mới làm tiếp', techConcept: 'Synchronous RPC (REST / gRPC)', meaning: 'Đơn giản nhưng tạo phụ thuộc chặt về thời gian sống (Temporal Coupling).' },
        { realLife: 'Viết phiếu đặt vào khay chờ phòng sau tự lấy làm dần', techConcept: 'Asynchronous Messaging (Queue)', meaning: 'Cắt đứt sự chờ đợi trực tiếp, hấp thụ tải đột biến tốt.' },
        { realLife: 'Treo biển tạm ngừng món hỏng để không ùn tắc cả quán', techConcept: 'Circuit Breaker (`Closed`/`Open`/`Half-Open`)', meaning: 'Ngắt gọi dịch vụ đang bệnh, trả Fallback ngay lập tức để cứu cả hệ thống.' },
      ],
    },
    sections: [
      {
        heading: '8 Ngộ nhận kinh điển về Hệ phân tán (Fallacies of Distributed Computing)',
        paragraphs: [
          'Được L. Peter Deutsch và các kỹ sư Sun Microsystems đúc kết từ năm 1994 nhưng đến nay hàng nghìn hệ thống Microservices vẫn sập đúng vì vi phạm 8 điều tưởng như "hiển nhiên" này:',
        ],
        table: {
          headers: ['#', 'Ngộ nhận nguy hiểm (Tưởng là thật)', 'Thực tế tàn khốc trên Production'],
          rows: [
            ['1', 'Mạng luôn đáng tin cậy (Network is reliable)', 'Switch hỏng, cáp đứt, DNS lag, gói tin rớt — mọi cuộc gọi mạng đều CÓ THỂ thất bại!'],
            ['2', 'Độ trễ bằng 0 (Latency is zero)', 'Gọi 10 Microservice nối tiếp × 30 ms = 300 ms chưa kể thời gian DB & Serialization!'],
            ['3', 'Băng thông vô hạn (Bandwidth is infinite)', 'Truyền JSON béo phì hàng chục MB giữa các service gây nghẽn card mạng & tốn CPU parse JSON.'],
            ['4', 'Mạng nội bộ luôn an toàn (Network is secure)', 'Zero-Trust: 1 container bị hack là kẻ tấn công dò ngang sang toàn bộ service nội bộ nếu không mã hóa/xác thực (mTLS).'],
            ['5', 'Cấu trúc mạng không đổi (Topology doesn\'t change)', 'Container/Pod Kubernetes chết và sinh mới với IP khác liên tục → bắt buộc có Service Discovery.'],
            ['6', 'Chỉ có 1 quản trị viên duy nhất', 'Nhiều team triển khai độc lập phiên bản mới cũ lẫn lộn → API phải luôn tương thích ngược (Backward Compatible).'],
            ['7', 'Chi phí vận chuyển bằng 0', 'Đóng gói (Serialize/Deserialize JSON), mã hóa TLS và lưu lượng Cross-AZ trên AWS đều tốn CPU và tiền thật!'],
            ['8', 'Mạng đồng nhất', 'Hạ tầng gồm đủ ngôn ngữ (Go, Java, Node, Python), hệ điều hành và chất lượng mạng khác nhau.'],
          ],
        },
      },
      {
        heading: 'Vòng đời 3 trạng thái của Circuit Breaker (Cầu dao ngắt mạch)',
        paragraphs: [
          'Biểu đồ máy trạng thái (State Machine) giúp bạn nắm chắc cách một Circuit Breaker (như Resilience4j, Opossum, Envoy Outlier Detection) bảo vệ hệ thống và tự động hồi phục:',
        ],
        code: {
          language: 'text',
          caption: 'Máy trạng thái Circuit Breaker: Closed ↔ Open ↔ Half-Open',
          content: `          Tỉ lệ lỗi > 50% (trong 20 req gần nhất)
    ┌──────────────────────────────────────────────────┐
    │                                                  ▼
┌────────┐                                        ┌────────┐
│ CLOSED │  (Bình thường: cho request đi qua)     │  OPEN  │ (Ngắt mạch!
└────────┘                                        └────────┘  Trả Fallback
    ▲                                                  │      ngay trong 1ms)
    │                                                  │
    │ 3/3 req thử                                      │ Sau thời gian nghỉ
    │ thành công                                       │ (Cooldown: 30 giây)
    │                                                  ▼
    │                                            ┌───────────┐
    └────────────────────────────────────────────│ HALF-OPEN │
                     Có 1 req thử thất bại       └───────────┘
         ◄─────────────────────────────────────────────┘ (Quay lại OPEN ngay!)`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Bão thử lại (Retry Storm) — Thuốc chữa biến thành thuốc độc!',
        scenario: 'Chuỗi 3 service gọi nối tiếp nhau `A → B → C`. Mỗi tầng đều đặt chính sách `Retry = 3 lần` khi thấy chậm/lỗi. Khi `C` chỉ hơi quá tải một chút…',
        impact: '1 request từ khách tạo ra `3` lần gọi ở B, mỗi lần lại sinh `3` lần ở C → `3 × 3 × 3 = 27×` lượng traffic nhân cấp số nhân, biến một cú lag nhỏ thành cơn sóng DDoS nội bộ đánh sập hoàn toàn `C`!',
        mitigation: 'Chỉ Retry ở **1 tầng hợp lý** (tránh nhân tầng), dùng **Exponential Backoff + Full Jitter** (tránh gọi dồn cùng tích tắc), đặt **Retry Budget** (tối đa 10% tổng traffic được retry) và kết hợp **Circuit Breaker**!',
      },
      {
        title: 'Bẫy Distributed Monolith (Khối đơn thể phân tán — Tệ nhất cả hai thế giới!)',
        scenario: 'Tách thành 15 Microservices nhưng tất cả cùng dùng chung 1 Database, và mỗi khi sửa 1 cột phải deploy đồng loạt cả 8 service cùng lúc mới chạy được.',
        impact: 'Mất sạch sự đơn giản & tốc độ của Monolith, lại lãnh đủ 100% độ trễ mạng, lỗi phân tán và chi phí vận hành của Microservices!',
        mitigation: 'Mỗi Microservice phải sở hữu **Database riêng** (Database-per-Service), giao tiếp qua Contract API/Event tương thích ngược và có thể **deploy hoàn toàn độc lập**.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khi bắt đầu xây dựng một sản phẩm startup mới (team 5 kỹ sư)',
        junior: 'Lập tức chia thành 12 Microservices chạy trên Kubernetes + Kafka + Service Mesh vì thấy "các công ty lớn đều làm thế".',
        senior: 'Xây **Modular Monolith** (tách module rõ ràng theo nghiệp vụ trong 1 codebase & 1 quy trình deploy gọn nhẹ). Chỉ tách 1 module thành Microservice riêng khi thực sự gặp nút cổ chai về mở rộng độc lập hoặc quy mô tổ chức (nhiều team).',
      },
      {
        topic: 'Thiết lập gọi HTTP/gRPC sang service nội bộ khác',
        junior: 'Dùng `fetch("http://shipping-svc/fee")` với cấu hình mặc định (không có Timeout, không có Fallback, không có Bulkhead).',
        senior: 'Luôn cấu hình tường minh **Connect Timeout** (VD: 500 ms) + **Read Timeout** (VD: 2.000 ms), bọc trong **Circuit Breaker** kèm **Fallback** hợp lý, và tách **Bulkhead** (giới hạn số kết nối tối đa sang từng dịch vụ để 1 dịch vụ chậm không ăn hết tài nguyên của các dịch vụ khác).',
      },
    ],
    myths: [
      {
        myth: 'Microservices luôn chạy nhanh hơn và dễ mở rộng hơn Monolith.',
        truth:
          'Về **độ trễ một request đơn lẻ**, Monolith luôn nhanh hơn vì gọi trong RAM! Microservices giúp **mở rộng tổ chức (nhiều team deploy độc lập)** và **scale riêng phần nóng** (VD: scale 50 node Search mà không cần nhân bản cả khối Billing), đánh đổi bằng độ trễ mạng và độ phức tạp vận hành rất lớn.',
      },
    ],
    references: [
      { label: 'Martin Fowler — MonolithFirst', url: 'https://martinfowler.com/bliki/MonolithFirst.html' },
      { label: 'Martin Fowler — CircuitBreaker Pattern', url: 'https://martinfowler.com/bliki/CircuitBreaker.html' },
      { label: 'AWS Builders\' Library — Timeouts, retries, and backoff with jitter', url: 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/' },
    ],
  },
  realWorld: [
    {
      app: 'Amazon / Netflix / Grab',
      tag: 'Bảo vệ trước lỗi dây chuyền',
      title: 'Chiếc nút "Mua ngay" không bao giờ được chết chỉ vì mục "Sản phẩm tương tự" bị lỗi',
      story:
        'Trang chi tiết sản phẩm của Amazon hay màn hình đặt xe Grab gọi hàng chục dịch vụ phụ trợ (gợi ý, lịch sử xem, đánh giá, mã giảm giá). Họ chia rõ dịch vụ thành nhóm **Critical (Sống còn)** và **Non-Critical (Phụ trợ)**, đặt **Circuit Breaker & Bulkhead** độc lập cho từng dịch vụ. Nếu hệ thống gợi ý AI gặp sự cố, cầu dao tự ngắt trong vài mili-giây và ẩn gọn mục gợi ý đi — doanh thu đặt hàng vẫn chảy đều 100%!',
      takeaway: 'Hệ thống kiên cường không phải hệ thống không bao giờ hỏng, mà là hệ thống biết **cô lập chỗ hỏng** để phần sống còn tiếp tục chạy.',
    },
  ],
  lab: {
    summary: 'Tự viết một lớp **Circuit Breaker** mini bằng Node.js (~30 dòng code) để quan sát trực tiếp quá trình nhảy trạng thái `CLOSED → OPEN → HALF-OPEN → CLOSED` khi dịch vụ đích gặp lỗi rồi hồi phục.',
    tools: ['Node.js', 'Terminal'],
    steps: [
      {
        title: 'Chạy mô phỏng Circuit Breaker chuyển trạng thái trong Node.js',
        instruction: 'Chạy đoạn script ngắn sau để quan sát 3 lần lỗi liên tiếp làm cầu dao nhảy sang `OPEN`, lập tức chặn gọi dịch vụ lỗi (Fail-Fast) và trả Fallback.',
        command: 'node -e "let fails=0,state=\'CLOSED\';const call=(ok)=>{if(state===\'OPEN\')return \'FALLBACK (1ms)\';if(!ok){fails++;if(fails>=3)state=\'OPEN\';return \'ERR\';}fails=0;return \'OK\';};console.log([false,false,false,false,false].map(x=>call(x)+` [${state}]`));"',
        expectedOutput: "[ 'ERR [CLOSED]', 'ERR [CLOSED]', 'ERR [OPEN]', 'FALLBACK (1ms) [OPEN]', 'FALLBACK (1ms) [OPEN]' ]",
        tip: 'Để ý ở lần gọi thứ 4 và 5, hàm KHÔNG hề gọi dịch vụ hỏng nữa mà trả `FALLBACK` ngay tức thì!',
      },
      {
        title: 'Kiểm chứng hiệu ứng Timeout bằng curl `--max-time`',
        instruction: 'Giả lập dịch vụ downstream bị treo 5 giây nhưng client đặt cứng timeout 2 giây để không bị chôn chân chờ.',
        command: 'curl.exe -w "\\nTime: %{time_total}s\\n" --max-time 2 https://httpbin.org/delay/5',
        expectedOutput: 'curl: (28) Operation timed out after 2000 milliseconds...\nTime: 2.0xx s',
      },
    ],
    reflectionQuestions: [
      'Trong một chuỗi gọi đồng bộ gồm 4 Microservice nối tiếp (`A → B → C → D`), nếu mỗi dịch vụ có độ sẵn sàng (Availability) là `99%`, thì độ sẵn sàng tổng thể của toàn chuỗi chỉ còn bao nhiêu % (`0.99⁴`)?',
      'Sự khác biệt giữa **Circuit Breaker** và **Bulkhead** (vách ngăn tàu thủy) trong việc chống Cascading Failure là gì?',
    ],
  },
  quiz: [
    {
      id: 'm8-01-q1',
      kind: 'single',
      prompt: 'Sự khác biệt lớn nhất về mặt giao tiếp giữa **Monolith** và **Microservices** là gì?',
      options: [
        'Monolith chỉ viết được bằng PHP, Microservices chỉ viết bằng Go',
        'Monolith gọi hàm trực tiếp trong cùng bộ nhớ RAM (~nano-giây, không rớt mạng); Microservices gọi qua mạng (ms, có độ trễ, mất gói và lỗi một phần)',
        'Microservices không cần Database',
        'Monolith không hỗ trợ HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Mọi rắc rối lớn nhất của Microservices (độ trễ, timeout, partial failure, distributed transaction) đều bắt nguồn từ việc biến lời gọi hàm trong RAM thành cuộc gọi qua mạng.',
    },
    {
      id: 'm8-01-q2',
      kind: 'single',
      prompt: 'Điều nào sau đây là một trong **8 ngộ nhận kinh điển về hệ phân tán** (Fallacies of Distributed Computing)?',
      options: [
        'Mạng luôn có thể bị rớt gói tin',
        'Cho rằng "Mạng luôn đáng tin cậy và độ trễ bằng 0"',
        'Cần mã hóa TLS khi truyền dữ liệu nhạy cảm',
        'Phải có Timeout khi gọi API bên ngoài',
      ],
      correctIndex: 1,
      explanation: 'Hai ngộ nhận đầu tiên và phổ biến nhất là tin rằng "The network is reliable" và "Latency is zero".',
    },
    {
      id: 'm8-01-q3',
      kind: 'incident',
      context: 'Dịch vụ `Loyalty` (tích điểm thành viên) gặp lỗi khóa bảng DB nên mỗi request bị treo 40 giây. `Order Service` gọi đồng bộ sang `Loyalty` mà không đặt Timeout cũng không có Circuit Breaker. Sau 2 phút, toàn bộ hệ thống đặt hàng sập hoàn toàn!',
      prompt: 'Hiện tượng này gọi là gì và giải pháp chặn đứng chuẩn mực nhất là gì?',
      options: [
        'Cache Penetration → Cài thêm Bloom Filter',
        'Cascading Failure (Lỗi dây chuyền) → Đặt Timeout chặt + Circuit Breaker (ngắt mạch khi lỗi) hoặc tách tích điểm sang hàng đợi bất đồng bộ (Async Queue)',
        'DNS Spoofing → Đổi nhà cung cấp tên miền',
        'CORS Error → Thêm header Access-Control-Allow-Origin',
      ],
      correctIndex: 1,
      explanation: 'Dịch vụ phụ bị chậm giữ kẹt toàn bộ thread pool của dịch vụ chính gây hiệu ứng domino. Tách tích điểm thành sự kiện Async (hoặc bọc Timeout + Circuit Breaker) sẽ bảo vệ hoàn toàn luồng đặt hàng.',
    },
    {
      id: 'm8-01-q4',
      kind: 'single',
      prompt: 'Trong mẫu **Circuit Breaker**, vai trò của trạng thái **`Half-Open`** là gì?',
      options: [
        'Tắt hẳn server để tiết kiệm điện',
        'Cho phép thả thử một số lượng nhỏ request thăm dò sau thời gian nghỉ (cooldown) để kiểm tra xem dịch vụ đích đã hồi phục hay chưa',
        'Chia đôi dữ liệu JSON gửi đi',
        'Chạy song song 2 bản Database',
      ],
      correctIndex: 1,
      explanation: 'Nếu không có `Half-Open`, cầu dao ở trạng thái `Open` sẽ đóng băng mãi mãi hoặc mở ào ạt 100% traffic làm dịch vụ vừa sống lại bị đánh sập lần nữa.',
    },
    {
      id: 'm8-01-q5',
      kind: 'single',
      prompt: 'Tại sao việc đặt Retry 3 lần ở TẤT CẢ các tầng trong chuỗi gọi đồng bộ `A → B → C → D` lại cực kỳ nguy hiểm?',
      options: [
        'Vì chuẩn HTTP chỉ cho phép Retry tối đa 1 lần',
        'Vì gây ra **Retry Storm** — lượng request nhân theo cấp số nhân (3×3×3 = 27×) đánh sập hoàn toàn dịch vụ đang hấp hối',
        'Vì làm hỏng chứng chỉ SSL',
        'Vì làm trình duyệt tự xóa Cookie',
      ],
      correctIndex: 1,
      explanation: 'Retry tầng chồng tầng khuếch đại lưu lượng theo hàm mũ ngay lúc hệ thống yếu nhất; cần hạn chế tầng Retry, thêm Exponential Backoff + Jitter và Circuit Breaker.',
    },
  ],
  interview: [
    {
      question: 'Giải thích mẫu **Bulkhead (Vách ngăn khoang tàu)** khi kết hợp với Circuit Breaker trong Microservices.',
      answer:
        'Giống như con tàu chia thân thành nhiều khoang kín nước để thủng 1 khoang không chìm cả tàu, Bulkhead cô lập tài nguyên (Thread Pool hoặc Connection Pool riêng) cho từng dịch vụ downstream. Ví dụ `Order Service` cấp riêng tối đa 20 connection cho `Shipping` và 100 connection cho `Payment`: dù `Shipping` bị treo chậm, nó chỉ chiếm tối đa 20 connection đó, còn 100 connection cho `Payment` vẫn hoạt động bình thường.',
    },
    {
      question: 'Trong tình huống nào một startup NÊN chọn giữ nguyên Modular Monolith thay vì tách Microservices?',
      answer:
        'Khi đội ngũ còn nhỏ (< 20–30 kỹ sư), ranh giới nghiệp vụ (Domain Boundary) vẫn đang thay đổi liên tục và chưa có bài toán mở rộng độc lập cực đoan. Modular Monolith giúp tốc độ ra tính năng nhanh gấp 3–5 lần, dễ debug, có ACID transaction đơn giản, và khi phân chia module sạch sẽ thì sau này tách 1 phần nóng ra Microservice cũng rất nhẹ nhàng.',
    },
  ],
  deliverable: {
    title: 'Kiểm toán & gia cố kiến trúc cho luồng Đặt hàng gồm 4 Microservices chống Cascading Failure',
    brief: `Hiện tại \`Order Service\` đang gọi đồng bộ tuần tự (Sync HTTP, không Timeout) 4 dịch vụ khi khách bấm Đặt hàng:
1) \`Inventory\` (kiểm tra & giữ hàng)
2) \`Payment\` (trừ tiền thẻ)
3) \`Email\` (gửi hóa đơn PDF)
4) \`Loyalty\` (cộng điểm thưởng)
Hãy thiết kế lại luồng giao tiếp này: dịch vụ nào giữ **Sync**, dịch vụ nào chuyển sang **Async**, và đề xuất bộ cấu hình bảo vệ (**Timeout, Circuit Breaker, Fallback, Bulkhead**) cho các dịch vụ giữ Sync.`,
    rubric: [
      '35% Phân loại đúng: `Inventory` & `Payment` giữ Sync (cần kết quả ngay); `Email` & `Loyalty` chuyển sang Async Queue (không chặn khách chờ)',
      '35% Đề xuất đầy đủ cấu hình Timeout cụ thể, trạng thái Circuit Breaker (`Open`/`Half-Open`) và Bulkhead cô lập connection pool',
      '30% Nêu rõ nguyên tắc an toàn khi Retry dịch vụ `Payment` (phải có Idempotency Key chống trừ tiền 2 lần!)',
    ],
    sampleSolution: `- **1) Tách Sync vs Async:**\n  - **Giữ Sync (cần kết quả tức thì):** \`Inventory\` (giữ chỗ tồn kho) và \`Payment\` (xác nhận thanh toán).\n  - **Chuyển Async (đẩy sự kiện \`OrderPaid\` vào Message Queue):** \`Email\` (gửi hóa đơn) và \`Loyalty\` (cộng điểm). Nếu 2 dịch vụ này sập, khách vẫn đặt hàng thành công trong 200 ms và email/điểm sẽ tự xử lý bù khi chúng sống lại!\n- **2) Gia cố các lời gọi Sync:**\n  - Đặt **Timeout chặt**: \`Inventory\` (1s), \`Payment\` (5s).\n  - **Bulkhead**: tách riêng HTTP Connection Pool cho \`Inventory\` và \`Payment\`.\n  - **Circuit Breaker**: nếu \`Payment\` lỗi > 50% trong 20 request → chuyển \`OPEN\` 30s, trả thông báo bảo trì cổng thanh toán (hoặc chuyển sang cổng dự phòng COD) thay vì treo hệ thống.\n  - **Chống trừ tiền 2 lần**: mọi lời gọi sang \`Payment\` bắt buộc kèm \`Idempotency-Key: order_id\` trước khi cho phép Retry!`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao gọi **gRPC** nội bộ giữa các Microservices thường được ưa chuộng hơn REST/JSON ở quy mô lớn?',
      expectedPoints: 'gRPC chạy trên **HTTP/2** (ghép kênh multiplexing trên 1 kết nối TCP, hỗ trợ streaming 2 chiều) và dùng định dạng nhị phân **Protocol Buffers (Protobuf)** nhỏ gọn, parse nhanh hơn JSON 5–10 lần, đồng thời ép chặt hợp đồng kiểu dữ liệu (strict schema contract) giữa các team khác ngôn ngữ.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Nếu một Circuit Breaker đang ở trạng thái `OPEN`, liệu chỉ số giám sát (Monitoring Alert) có cần báo động cho kỹ sư trực không, hay cứ để hệ thống tự trả Fallback im lặng?',
      expectedPoints: 'BẮT BUỘC phải bắn cảnh báo (Alert) ngay lập tức! Circuit Breaker giúp cứu hệ thống không sập dây chuyền, nhưng trạng thái `OPEN` nghĩa là một dịch vụ downstream đang thực sự gặp sự cố và khách đang nhận trải nghiệm suy giảm (degraded) — SRE phải được báo động để điều tra và sửa gốc rễ dịch vụ đó.',
    },
  ],
};

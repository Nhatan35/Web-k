import type { Lesson } from '../../types';

export const m4_04_grpc: Lesson = {
  slug: 'm4-04-grpc',
  module: 4,
  order: 4,
  code: '4.4',
  title: 'RPC & gRPC',
  subtitle: 'Hiểu sâu gọi hàm từ xa (RPC), Protocol Buffers nhị phân siêu nhỏ gọn từ file `.proto`, HTTP/2 Multiplexing và 4 kiểu Streaming giúp gRPC thống trị Microservices.',
  minutes: 20,
  level: 'advanced',
  outcomes: [
    'Giải thích mô hình RPC (Remote Procedure Call) và cách gRPC sinh code Stub cho nhiều ngôn ngữ từ file `.proto`',
    'Hiểu vì sao định dạng nhị phân Protocol Buffers (Protobuf) nhỏ hơn và giải mã nhanh gấp 5–10 lần JSON',
    'Phân biệt chính xác 4 kiểu giao tiếp của gRPC trên HTTP/2: Unary, Server Streaming, Client Streaming và Bidirectional Streaming',
    'Đánh giá đúng lý do gRPC mạnh cho giao tiếp nội bộ Microservices nhưng ít dùng trực tiếp trên trình duyệt (và vai trò của gRPC-Web)',
  ],
  nodes: [
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'REST/JSON bên ngoài', x: 130, y: 230 },
    { id: 'order', kind: 'server', label: 'Order Service', sublabel: 'Go (gRPC Client Stub)', x: 400, y: 230 },
    { id: 'pay', kind: 'server', label: 'Payment Service', sublabel: 'Java (gRPC Server)', x: 740, y: 120 },
    { id: 'inv', kind: 'server', label: 'Inventory Service', sublabel: 'Rust (gRPC Server)', x: 740, y: 340 },
  ],
  edges: [
    { from: 'gw', to: 'order', label: 'HTTP/1.1 JSON' },
    { from: 'order', to: 'pay', label: 'HTTP/2 + Protobuf' },
    { from: 'order', to: 'inv', label: 'HTTP/2 Stream' },
  ],
  steps: [
    {
      title: 'Vấn đề nội bộ Microservices: JSON cồng kềnh & tốn CPU parse hàng nghìn lần/giây',
      shortTitle: 'Nghẽn JSON',
      phase: 'problem',
      body: 'Một đơn hàng đi qua 10 microservice nội bộ. Nếu mỗi dịch vụ lại chuyển đổi đối tượng sang chuỗi chữ `JSON` dài lê thê (lặp đi lặp lại tên trường `"order_id"`, `"amount_vnd"`) qua HTTP/1.1, băng thông nội bộ và 30–40% CPU bị đốt sạch chỉ cho việc đóng gói/giải mã chuỗi!',
      visibleNodes: ['gw', 'order', 'pay', 'inv'],
      highlight: ['order'],
      packets: [
        { from: 'order', to: 'pay', type: 'request', label: 'JSON 420 bytes (chữ rõ, lặp key)' },
        { from: 'pay', to: 'order', type: 'error', label: 'Tốn CPU parse + dễ lệch kiểu dữ liệu' },
      ],
      metrics: { 'Kích thước gói': '420 bytes', 'An toàn kiểu': 'Yếu (lệch schema dễ sập)' },
    },
    {
      title: 'Bước 1: Khai báo hợp đồng chặt chẽ bằng file `.proto` & sinh code tự động',
      shortTitle: 'File .proto',
      phase: 'setup',
      body: 'Hai đội Go và Java thống nhất một file `payment.proto` duy nhất: đánh số thẻ (`1`, `2`, `3`) cho từng trường thay vì gửi tên chuỗi. Trình biên dịch `protoc` tự động sinh ra **Client Stub** cho Go và **Server Interface** cho Java — gọi dịch vụ từ xa trông hệt như gọi hàm cục bộ!',
      visibleNodes: ['order', 'pay'],
      highlight: ['order', 'pay'],
      packets: [
        { from: 'order', to: 'pay', type: 'event', label: 'Hợp đồng chung: payment.proto' },
      ],
      metrics: { 'Đa ngôn ngữ': 'Go ↔ Java ↔ Rust ↔ Python', 'Lệch schema': 'Bị chặn ngay khi compile' },
    },
    {
      title: 'Bước 2: Đóng gói nhị phân Protobuf + HTTP/2 Multiplexing (Unary RPC)',
      shortTitle: 'Unary + H2',
      phase: 'solution',
      body: '`Order Service` gọi `paymentClient.Charge(req)`. Dữ liệu được nén thành **chuỗi byte nhị phân** nhỏ gọn (chỉ còn ~65 byte thay vì 420 byte) và chạy ghép kênh (**Multiplexing**) song song trên duy nhất 1 kết nối TCP HTTP/2!',
      visibleNodes: ['gw', 'order', 'pay'],
      highlight: ['order', 'pay'],
      packets: [
        { from: 'order', to: 'pay', type: 'request', label: 'Protobuf 65B (Stream #1: Charge)' },
        { from: 'pay', to: 'order', type: 'response', label: 'Protobuf 32B (Status: OK)' },
      ],
      metrics: { 'Kích thước gói': '65 bytes (giảm 84%)', 'Tốc độ parse': 'Nhanh gấp 6–10×' },
    },
    {
      title: 'Kiểu 2 & 3: Server Streaming & Client Streaming trên HTTP/2',
      shortTitle: '1-Chiều Stream',
      phase: 'solution',
      body: 'Nhờ HTTP/2 hỗ trợ luồng khung nhị phân (binary frames), gRPC mở sẵn hai chế độ streaming cực mạnh:\n- **Server Streaming**: Gửi 1 request → Server đẩy liên tục nhiều gói (ví dụ: bảng giá chứng khoán, kết quả tìm kiếm lớn).\n- **Client Streaming**: Client đẩy liên tục nhiều mảnh (ví dụ: cảm biến IoT, upload log) → Server trả 1 tổng kết.',
      visibleNodes: ['order', 'inv'],
      highlight: ['inv'],
      packets: [
        { from: 'order', to: 'inv', type: 'request', label: 'WatchStock(sku="IP16")' },
        { from: 'inv', to: 'order', type: 'event', label: 'Stream #1: còn 15 chiếc' },
        { from: 'inv', to: 'order', type: 'event', label: 'Stream #2: còn 14 chiếc' },
      ],
      metrics: { 'Kết nối TCP': 'Duy nhất 1 kết nối', 'Độ trễ sự kiện': '< 5 ms' },
    },
    {
      title: 'Kiểu 4: Bidirectional Streaming — Cả hai phía nói chuyện song song độc lập',
      shortTitle: '2-Chiều Stream',
      phase: 'solution',
      body: 'Cả Client lẫn Server cùng lúc gửi và nhận luồng tin nhắn độc lập trên cùng một kênh (ví dụ: dịch vụ chat nội bộ, định vị tài xế Grab thời gian thực, nhận diện giọng nói streaming).',
      visibleNodes: ['order', 'pay', 'inv'],
      highlight: ['order', 'inv'],
      packets: [
        { from: 'order', to: 'inv', type: 'request', label: 'Gửi tọa độ GPS t1, t2...' },
        { from: 'inv', to: 'order', type: 'response', label: 'Trả tuyến đường cập nhật r1, r2...' },
      ],
      metrics: { 'Kiểu luồng': 'Full-Duplex HTTP/2', 'Deadline/Timeout': 'Lan truyền tự động' },
    },
    {
      title: 'Tổng kết: Mô hình lai kinh điển — REST ngoài cửa, gRPC bên trong!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Trình duyệt web không điều khiển trực tiếp được HTTP/2 frames nên không gọi gRPC thuần được (trừ khi qua proxy `gRPC-Web`). Kiến trúc phổ biến nhất hiện nay là: **REST/GraphQL** giữa Client ↔ API Gateway, và **gRPC** siêu tốc giữa các Microservices phía sau!',
      visibleNodes: ['gw', 'order', 'pay', 'inv'],
      packets: [
        { from: 'gw', to: 'order', type: 'request', label: 'REST JSON từ Web/App' },
        { from: 'order', to: 'pay', type: 'request', label: 'gRPC Protobuf nội bộ' },
        { from: 'order', to: 'inv', type: 'request', label: 'gRPC Protobuf nội bộ' },
      ],
      metrics: { 'Ngoài biên': 'REST / GraphQL', 'Nội bộ': 'gRPC + Protobuf' },
    },
  ],
  theory: {
    intro:
      '**gRPC** (Google Remote Procedure Call — mã nguồn mở thuộc CNCF) kết hợp 3 mảnh ghép tối ưu nhất của mạng hiện đại: mô hình **RPC**, định dạng nhị phân **Protocol Buffers**, và tầng truyền tải **HTTP/2**.',
    beginnerAnalogy: {
      headline: 'JSON giống "Gửi thư tay viết đầy đủ câu chữ", còn gRPC/Protobuf giống "Nói chuyện bằng mã mật điện báo trên đường dây nóng"!',
      story:
        '- **REST + JSON**: Mỗi lần kho hàng gọi sang kế toán, họ viết nguyên bức thư dài: `"Tên sản phẩm: Áo thun, Số lượng: 5, Thành tiền: 500000"`. Người đọc lại phải ngồi đọc từng chữ rồi tách số ra — dễ hiểu cho con người nhưng cực tốn giấy và chậm khi phải gửi 100.000 bức/giây!\n- **gRPC + Protobuf**: Hai phòng ban thống nhất sẵn một **quyển bảng mã mật (`.proto`)**: số `1` luôn là mã hàng, số `2` luôn là số lượng, số `3` luôn là số tiền. Từ đó trở đi, kho hàng chỉ bấm điện báo nhị phân ngắn tủn `[1: 42, 2: 5, 3: 500000]` trên một **đường dây nóng mở sẵn 24/7 (HTTP/2)**.\n- Người ngoài nhìn vào chuỗi số không hiểu (khó debug bằng mắt thường hơn JSON), nhưng máy tính hai bên đọc nhanh như chớp và tốn cực ít băng thông!',
      mapping: [
        { realLife: 'Quyển bảng mã thống nhất số 1, 2, 3 giữa hai phòng ban', techConcept: 'File `.proto` (Protobuf Schema)', meaning: 'Đánh số thẻ (field tag) cố định để không phải gửi tên trường dài dòng qua mạng.' },
        { realLife: 'Bản điện báo nén nhị phân ngắn gọn', techConcept: 'Protocol Buffers (Wire Format)', meaning: 'Kích thước nhỏ hơn JSON 3–5×, tốc độ serialize/deserialize nhanh hơn 5–10×.' },
        { realLife: 'Đường dây nóng mở sẵn cho phép nói nhiều cuộc song song', techConcept: 'HTTP/2 Multiplexing', meaning: 'Gửi hàng trăm lời gọi RPC đồng thời trên 1 kết nối TCP không bị nghẽn đầu dòng HTTP.' },
        { realLife: 'Trợ lý tự quay số hộ khi bạn chỉ cần nói "Gọi phòng Kế toán"', techConcept: 'Generated Client Stub', meaning: 'Code tự sinh giúp gọi dịch vụ ở máy chủ khác tự nhiên như gọi hàm cục bộ.' },
      ],
    },
    sections: [
      {
        heading: '1. Cấu trúc một file `.proto` và 4 kiểu RPC của gRPC',
        paragraphs: [
          'Chỉ với một file `.proto` ngắn gọn, công cụ `protoc` có thể sinh mã nguồn chuẩn xác cho hơn 12 ngôn ngữ (Go, Java, C#, Rust, Python, Node.js, C++):',
        ],
        code: {
          language: 'protobuf',
          caption: 'order.proto — Khai báo đầy đủ cả 4 kiểu giao tiếp của gRPC',
          content: `syntax = "proto3";
package shop.order.v1;

message ChargeRequest {
  string order_id = 1;     // Số 1, 2, 3 là Field Tag (TUYỆT ĐỐI không đổi số cũ!)
  int64  amount_vnd = 2;
  string currency = 3;
}

message ChargeResponse {
  bool   success = 1;
  string transaction_id = 2;
}

service PaymentService {
  // 1. Unary: 1 request → 1 response (giống gọi hàm bình thường)
  rpc Charge (ChargeRequest) returns (ChargeResponse);

  // 2. Server Streaming: 1 request → luồng nhiều response
  rpc WatchPaymentEvents (ChargeRequest) returns (stream ChargeResponse);

  // 3. Client Streaming: luồng nhiều request → 1 response tổng hợp
  rpc UploadReceiptChunks (stream ChargeRequest) returns (ChargeResponse);

  // 4. Bidirectional Streaming: 2 luồng gửi/nhận độc lập song song
  rpc LiveSettlement (stream ChargeRequest) returns (stream ChargeResponse);
}`,
        },
      },
      {
        heading: '2. So sánh kiến trúc: REST/JSON vs gRPC/Protobuf',
        paragraphs: [
          'Hiểu rõ biên giới của từng giao thức giúp bạn thiết kế hệ thống không bị "cưỡng ép công nghệ":',
        ],
        table: {
          headers: ['Tiêu chí', 'REST (HTTP/1.1 hoặc HTTP/2 + JSON)', 'gRPC (Bắt buộc HTTP/2 + Protobuf)'],
          rows: [
            ['Định dạng dữ liệu', 'Văn bản (JSON/UTF-8) — người đọc được trực tiếp', 'Nhị phân (Protobuf) — nhỏ gọn, máy đọc siêu nhanh'],
            ['Hợp đồng Schema', 'Tùy chọn (OpenAPI rời bên ngoài)', 'Bắt buộc (`.proto`), kiểm tra kiểu ngay lúc biên dịch'],
            ['Hỗ trợ Streaming', 'Hạn chế (cần thêm SSE / WebSocket riêng)', '4 kiểu Streaming tích hợp sẵn trên HTTP/2'],
            ['Hỗ trợ trình duyệt', '100% nguyên bản (`fetch`)', 'Không trực tiếp — cần proxy `gRPC-Web` hoặc `ConnectRPC`'],
            ['Load Balancing', 'L4 (TCP) hay L7 đều chạy tốt', 'L4 TCP bị **dính 1 kết nối HTTP/2** → bắt buộc L7 LB (Envoy/Linkerd)!'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Bẫy Load Balancing tầng L4 với gRPC trên Kubernetes!',
        scenario: 'Bạn triển khai 5 Pod của `Payment Service` phía sau Kubernetes `Service` (mặc định chia tải theo kết nối TCP ở tầng L4). `Order Service` mở 1 kết nối HTTP/2 bền bỉ.',
        impact: '100% lưu lượng gRPC đổ dồn vào DUY NHẤT 1 Pod khiến Pod đó quá tải chết, trong khi 4 Pod còn lại rảnh rỗi 0% CPU!',
        mitigation: 'Dùng **L7 Load Balancer hỗ trợ HTTP/2** (như Envoy Proxy, Istio Service Mesh, NGINX gRPC) hoặc bật **Client-side Load Balancing** (`round_robin` kèm Headless Service) để chia tải theo từng *Request/Stream* thay vì theo kết nối TCP.',
      },
      {
        title: 'Tái sử dụng Field Tag cũ trong file `.proto` gây hỏng dữ liệu ngầm',
        scenario: 'Kỹ sư xóa trường `string phone = 2;` rồi gán số `2` cho trường mới `int64 balance = 2;` mà không giữ từ khóa `reserved`.',
        impact: 'Service bản cũ vẫn gửi chuỗi số điện thoại ở thẻ số `2`, Service bản mới giải mã nhị phân ra một con số vô nghĩa làm lệch số dư khách hàng!',
        mitigation: 'TUYỆT ĐỐI không tái sử dụng Field Tag đã xóa. Luôn khai báo `reserved 2; reserved "phone";` trong file `.proto` và kiểm tra tự động bằng công cụ `buf breaking` trong CI.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Quản lý Timeout trong chuỗi gọi Microservices',
        junior: 'Không đặt Timeout/Deadline khi gọi gRPC; khi 1 service sâu bên trong bị treo DB, cả chuỗi 6 service phía trước bị treo cạn sạch luồng (cascading failure).',
        senior: 'Luôn đặt **gRPC Deadline** ngay từ API Gateway. gRPC tự động **lan truyền (propagate) thời gian còn lại** qua mọi hop (ví dụ tổng 500 ms → Service A tốn 100 ms thì Service B chỉ còn 400 ms) và tự hủy (cancel) toàn bộ nhánh khi hết giờ!',
      },
      {
        topic: 'Debug gói tin gRPC trên môi trường dev',
        junior: 'Cố dùng `curl` thuần hoặc nhìn log nhị phân không hiểu gì rồi chê gRPC khó dùng.',
        senior: 'Bật **gRPC Server Reflection** ở môi trường staging/dev và dùng công cụ chuyên dụng như `grpcurl`, Postman gRPC hoặc `Buf Studio` để gọi và kiểm tra trực quan như REST.',
      },
    ],
    myths: [
      {
        myth: 'gRPC sẽ thay thế hoàn toàn REST cho mọi API web trong tương lai gần.',
        truth:
          'Không! REST vẫn là vua cho **Public API** (đối tác bên ngoài dễ tích hợp bằng `curl` mà không cần compile `.proto`), cho trình duyệt web và cho nội dung cần cache trên CDN. Trong thực tế doanh nghiệp, REST và gRPC **bổ trợ lẫn nhau**.',
      },
    ],
    references: [
      { label: 'gRPC Official Documentation — Core Concepts', url: 'https://grpc.io/docs/what-is-grpc/core-concepts/' },
      { label: 'Protocol Buffers Language Guide (proto3)', url: 'https://protobuf.dev/programming-guides/proto3/' },
      { label: 'Kubernetes Blog — gRPC Load Balancing on Kubernetes without Tears', url: 'https://kubernetes.io/blog/2018/11/07/grpc-load-balancing-on-kubernetes-without-tears/' },
    ],
  },
  realWorld: [
    {
      app: 'Grab & Gojek Super App',
      tag: 'Microservices nội bộ siêu tốc',
      title: 'Hàng trăm dịch vụ Go, Java và Python giao tiếp bằng gRPC',
      story:
        'Khi bạn bấm đặt xe Grab, yêu cầu đi từ điện thoại qua API Gateway (REST/HTTP) rồi kích hoạt hàng loạt dịch vụ nội bộ: tính cước động (Pricing), tìm tài xế gần nhất (Matching), kiểm tra ví (Payment) và chấm điểm chống gian lận (Fraud). Toàn bộ lưu lượng Đông–Tây (East–West traffic) giữa các dịch vụ này dùng **gRPC + Protobuf**, cắt giảm độ trễ nối tầng và giữ hợp đồng dữ liệu chặt chẽ giữa hàng trăm kỹ sư.',
      takeaway: 'Càng nhiều microservice giao tiếp chéo đa ngôn ngữ, lợi ích về hiệu năng và Type-Safety của gRPC càng rõ rệt.',
    },
  ],
  lab: {
    summary: 'So sánh trực tiếp kích thước payload giữa JSON và Protobuf, đồng thời thử khám phá một gRPC server mẫu bằng công cụ `grpcurl`.',
    tools: ['Terminal', 'grpcurl (hoặc Postman hỗ trợ gRPC)'],
    steps: [
      {
        title: 'Kiểm tra danh sách service của một gRPC server công khai bằng Reflection',
        instruction: 'Chạy `grpcurl` trỏ tới server thử nghiệm `grpcb.in:9001` (TLS) để liệt kê các service đang mở.',
        command: 'grpcurl grpcb.in:9001 list',
        expectedOutput: 'grpc.reflection.v1alpha.ServerReflection\nhello.HelloService\n...',
      },
      {
        title: 'Gọi thử một Unary RPC `SayHello`',
        instruction: 'Truyền dữ liệu JSON đầu vào cho `grpcurl` (công cụ sẽ tự chuyển sang nhị phân Protobuf trước khi gửi qua HTTP/2).',
        command: 'grpcurl -d "{\\"greeting\\": \\"Xin chao gRPC\\"}" grpcb.in:9001 hello.HelloService/SayHello',
        expectedOutput: '{\n  "reply": "hello Xin chao gRPC"\n}',
        tip: 'Bạn cũng có thể mở Postman → New → gRPC Request và nhập `grpcb.in:9001` để test giao diện trực quan!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong Protobuf chúng ta KHÔNG được phép đổi số thẻ (Field Tag) của một trường đang chạy trên Production?',
      'Vì sao Kubernetes Service mặc định (tầng L4 TCP) lại làm mất cân bằng tải cho gRPC?',
    ],
  },
  quiz: [
    {
      id: 'm4-04-q1',
      kind: 'single',
      prompt: 'Yếu tố nào giúp Protocol Buffers (Protobuf) truyền qua mạng nhỏ gọn hơn JSON rất nhiều?',
      options: [
        'Nó xóa bỏ toàn bộ dữ liệu số',
        'Nó mã hóa dạng nhị phân và dùng số thẻ (Field Tag `1, 2, 3`) thay vì lặp lại tên chuỗi của từng trường trong mọi gói tin',
        'Nó tự động cắt ngắn mọi chuỗi tiếng Việt còn 5 ký tự',
        'Nó bỏ qua phần Header của TCP',
      ],
      correctIndex: 1,
      explanation: 'Protobuf sử dụng mã hóa nhị phân kết hợp Field Tag (Varint) thay vì gửi tên khóa văn bản lặp đi lặp lại như JSON, giúp giảm 3–5 lần dung lượng.',
    },
    {
      id: 'm4-04-q2',
      kind: 'single',
      prompt: 'gRPC chạy bắt buộc trên nền tảng giao thức truyền tải nào để đạt được Multiplexing và Streaming 2 chiều?',
      options: ['HTTP/1.0', 'HTTP/1.1', 'HTTP/2', 'FTP'],
      correctIndex: 2,
      explanation: 'gRPC được thiết kế chặt chẽ trên HTTP/2 (tận dụng Binary Framing, Header Compression HPACK và Multiplexing nhiều stream trên 1 kết nối TCP).',
    },
    {
      id: 'm4-04-q3',
      kind: 'incident',
      context: 'Đội bạn scale `PricingService` (dùng gRPC) từ 1 lên 6 replica trên Kubernetes để đón Flash Sale. Tuy nhiên khi tải tăng, hệ thống vẫn báo 1 Pod chạy 100% CPU còn 5 Pod kia gần như 0% CPU.',
      prompt: 'Nguyên nhân chính xác nhất và hướng khắc phục là gì?',
      options: [
        'Do 5 Pod mới chưa cài Protobuf',
        'Do gRPC giữ 1 kết nối HTTP/2 lâu dài nên L4 TCP Load Balancer dính toàn bộ request vào 1 Pod → cần chuyển sang L7 Load Balancing (Envoy/Service Mesh) hoặc Client-side LB',
        'Do HTTP/2 không cho phép mở quá 1 server',
        'Do file `.proto` viết thiếu dấu chấm phẩy',
      ],
      correctIndex: 1,
      explanation: 'L4 Load Balancer chỉ chia tải khi có *kết nối TCP mới*. Vì gRPC tái sử dụng 1 kết nối TCP HTTP/2 cho hàng vạn RPC, phải cân bằng tải ở tầng L7 (theo từng HTTP/2 stream/request).',
    },
    {
      id: 'm4-04-q4',
      kind: 'single',
      prompt: 'Trong 4 kiểu RPC của gRPC, kiểu nào phù hợp nhất cho bài toán "Một thiết bị cảm biến IoT gửi liên tục 1.000 mẫu đo nhiệt độ lên server rồi nhận 1 báo cáo tổng kết duy nhất"?',
      options: [
        'Unary RPC',
        'Server Streaming RPC',
        'Client Streaming RPC',
        'REST GET',
      ],
      correctIndex: 2,
      explanation: 'Client Streaming RPC cho phép client mở luồng gửi liên tiếp nhiều message và server trả về 1 response duy nhất sau khi nhận xong.',
    },
    {
      id: 'm4-04-q5',
      kind: 'single',
      prompt: 'Khi xóa một trường cũ trong file `.proto` đang chạy ở Production, hành động nào là bắt buộc để tránh làm hỏng dữ liệu tương thích ngược?',
      options: [
        'Lấy ngay số thẻ (Field Tag) vừa xóa gán cho trường mới cho đẹp dãy số',
        'Đánh dấu số thẻ và tên trường cũ bằng từ khóa `reserved` để không ai vô tình tái sử dụng',
        'Đổi tên file `.proto` thành `.json`',
        'Tắt hoàn toàn TLS trên mọi microservice',
      ],
      correctIndex: 1,
      explanation: 'Tái sử dụng số thẻ cũ sẽ khiến client/server cũ và mới giải mã sai kiểu dữ liệu. Từ khóa `reserved` khóa vĩnh viễn số thẻ đó tại thời điểm biên dịch.',
    },
  ],
  interview: [
    {
      question: 'Tại sao trình duyệt web không gọi trực tiếp được gRPC chuẩn mà phải qua `gRPC-Web` hoặc REST API Gateway?',
      answer:
        'Vì gRPC chuẩn yêu cầu quyền kiểm soát chi tiết ở tầng HTTP/2 framing (đặc biệt là HTTP/2 **Trailers** để gửi `grpc-status` và `grpc-message` ở cuối luồng) mà API `fetch`/`XHR` của trình duyệt không phơi bày ra cho JavaScript. Do đó cần một lớp dịch như Envoy `gRPC-Web` hoặc REST/GraphQL Gateway ở biên.',
    },
  ],
  deliverable: {
    title: 'Viết file `.proto` cho hệ thống theo dõi giao hàng thời gian thực',
    brief: `Thiết kế một file \`tracking.proto\` (proto3) cho dịch vụ \`TrackingService\` giữa App Tài xế / Gateway và Backend gồm:
1) Message \`LocationPoint\` (gồm \`driver_id\`, \`lat\`, \`lng\`, \`timestamp_ms\`).
2) Một **Client Streaming RPC** để tài xế đẩy liên tục tọa độ trong chuyến đi và nhận về \`TripSummary\`.
3) Một **Server Streaming RPC** để khách hàng theo dõi vị trí tài xế theo thời gian thực dựa trên \`order_id\`.`,
    rubric: [
      '35% Khai báo đúng cú pháp `proto3`, đặt `package`, kiểu dữ liệu chính xác (`double` cho lat/lng, `int64` cho timestamp_ms) và đánh số Field Tag rõ ràng',
      '35% Dùng đúng từ khóa `stream` cho đúng vị trí Request (Client Streaming) và Response (Server Streaming)',
      '30% Giải thích ngắn gọn lý do chọn gRPC + cảnh báo về L7 Load Balancing khi chạy trên Kubernetes',
    ],
    sampleSolution: `\`\`\`protobuf
syntax = "proto3";
package delivery.tracking.v1;

message LocationPoint {
  string driver_id = 1;
  double lat = 2;
  double lng = 3;
  int64  timestamp_ms = 4;
}

message TripSummary {
  string order_id = 1;
  double total_distance_km = 2;
  int32  total_points = 3;
}

message TrackOrderRequest {
  string order_id = 1;
}

service TrackingService {
  // Client Streaming: đẩy nhiều tọa độ → nhận 1 tổng kết
  rpc StreamDriverLocations (stream LocationPoint) returns (TripSummary);

  // Server Streaming: gửi 1 order_id → nhận liên tục tọa độ mới
  rpc WatchOrderLocation (TrackOrderRequest) returns (stream LocationPoint);
}
\`\`\`
*Lưu ý triển khai:* Khi chạy trên Kubernetes nhiều replica, bắt buộc đặt Envoy/Istio (L7 LB) để chia đều các stream HTTP/2.`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Giải thích cơ chế **Deadline Propagation** của gRPC giúp bảo vệ hệ thống Microservices khỏi hiệu ứng đổ domino (Cascading Failure) như thế nào?',
      expectedPoints: 'Khi Gateway đặt deadline 300 ms, gRPC truyền header `grpc-timeout` sang Service A → Service B → Service C. Nếu đến Service C đã hết 300 ms, Service C lập tức hủy bỏ xử lý và giải phóng tài nguyên thay vì tiếp tục chạy truy vấn nặng cho một người dùng đã rời đi.',
    },
    {
      role: 'Tech Lead',
      question: 'Nếu công ty có 1 đội nhỏ 3 người làm ứng dụng CRUD quản lý phòng khám đơn giản, bạn có đề xuất dùng gRPC cho mọi thứ không?',
      expectedPoints: 'KHÔNG! Với đội nhỏ và kiến trúc Monolith/CRUD đơn giản, REST + JSON + OpenAPI nhanh triển khai, dễ debug bằng trình duyệt/DevTools và ít chi phí hạ tầng hơn nhiều. Chỉ đầu tư gRPC khi có hệ thống đa microservice, đa ngôn ngữ, yêu cầu độ trễ siêu thấp hoặc cần streaming mạnh.',
    },
  ],
};

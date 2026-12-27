import type { Lesson } from '../../types';

export const m4_04_grpc: Lesson = {
  slug: 'm4-04-grpc',
  module: 4,
  order: 4,
  code: '4.4',
  title: 'RPC & gRPC',
  subtitle: 'Hiểu sâu mô hình gọi hàm từ xa (RPC), định dạng nhị phân Protocol Buffers siêu nhỏ gọn từ file `.proto`, HTTP/2 Multiplexing, 4 kiểu Streaming và cách tránh bẫy L4 Load Balancing trên Kubernetes.',
  minutes: 25,
  level: 'advanced',
  practicalGoal: {
    goal: 'Sau bài học này, bạn sẽ nắm vững kiến trúc giao tiếp nội bộ siêu tốc giữa các Microservices đa ngôn ngữ bằng gRPC + Protocol Buffers, biết viết hợp đồng `.proto` tương thích ngược vĩnh viễn và tránh được hai sự cố Production kinh điển là lệch tải L4 TCP trên Kubernetes và hiệu ứng đổ domino do thiếu Deadline.',
    applications: [
      {
        situation: 'Thiết kế luồng đặt hàng nội bộ đi qua 6 microservice viết bằng nhiều ngôn ngữ khác nhau (Go, Java, Rust, Python)',
        howYouUseIt: 'Chốt hợp đồng dữ liệu trong 1 file `.proto` duy nhất để sinh Client Stub/Server Interface có kiểm tra kiểu lúc biên dịch, cắt giảm 80% dung lượng mạng và 5–10× CPU đóng gói so với JSON.',
      },
      {
        situation: 'Xây dựng hệ thống đẩy vị trí GPS tài xế giao hàng hoặc nhận luồng dữ liệu cảm biến IoT thời gian thực giữa các service',
        howYouUseIt: 'Chọn chính xác kiểu Streaming trong gRPC (Client Streaming, Server Streaming hoặc Bidirectional Streaming) chạy ghép kênh trên duy nhất 1 kết nối TCP HTTP/2.',
      },
      {
        situation: 'Triển khai gRPC Service nhiều bản sao (replica) trên Kubernetes và bảo vệ hệ thống khỏi quá tải dây chuyền',
        howYouUseIt: 'Đặt L7 HTTP/2 Load Balancer (Envoy/Istio) hoặc Client-side LB để chia tải theo từng HTTP/2 stream (tránh dính toàn bộ vào 1 Pod), đồng thời áp đặt **gRPC Deadline Propagation** từ API Gateway.',
      },
    ],
    usedBy: ['Backend Engineer (Go/Java/Rust/C#)', 'Distributed Systems Architect', 'DevOps / SRE Engineer', 'Platform Engineer'],
  },
  outcomes: [
    'Giải thích tường tận mô hình RPC (Remote Procedure Call) và quy trình sinh code Stub đa ngôn ngữ từ file `.proto` bằng `protoc`',
    'Chứng minh vì sao mã hóa nhị phân Protocol Buffers (Field Tag + Varint) nhỏ hơn 3–5× và giải mã nhanh hơn 5–10× so với JSON',
    'Phân biệt và áp dụng chính xác 4 kiểu giao tiếp trên HTTP/2 của gRPC: Unary, Server Streaming, Client Streaming và Bidirectional Streaming',
    'Xử lý triệt để các bài toán Production: bẫy L4 TCP Load Balancing trên Kubernetes, quy tắc `reserved` Field Tag, Deadline Propagation và vai trò của `gRPC-Web`',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Web / Mobile', sublabel: 'REST / gRPC-Web', x: 120, y: 115 },
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Biên ngoài JSON', x: 130, y: 275 },
    { id: 'order', kind: 'server', label: 'Order Service', sublabel: 'Go (gRPC Stub)', x: 380, y: 240 },
    { id: 'envoy', kind: 'lb', label: 'L7 Envoy Proxy', sublabel: 'Chia HTTP/2 Stream', x: 580, y: 240 },
    { id: 'pay', kind: 'server', label: 'Payment Service', sublabel: 'Java (gRPC Server)', x: 830, y: 120 },
    { id: 'inv', kind: 'server', label: 'Inventory Service', sublabel: 'Rust (gRPC Server)', x: 830, y: 360 },
  ],
  edges: [
    { from: 'browser', to: 'gw', label: 'HTTPS JSON' },
    { from: 'gw', to: 'order', label: 'HTTP / Deadline 300ms' },
    { from: 'order', to: 'envoy', label: '1 TCP HTTP/2 + Protobuf' },
    { from: 'envoy', to: 'pay', label: 'Stream #1 (Unary)' },
    { from: 'envoy', to: 'inv', label: 'Stream #2 (Streaming)' },
  ],
  steps: [
    {
      title: 'Vấn đề nội bộ Microservices: JSON văn bản cồng kềnh đốt sạch CPU & băng thông',
      shortTitle: 'Nghẽn JSON',
      phase: 'problem',
      body: 'Khi 1 đơn hàng đi qua 10 microservice nội bộ, nếu mọi dịch vụ cứ chuyển đổi object sang chuỗi văn bản `JSON` (lặp đi lặp lại tên trường `"order_id"`, `"amount_vnd"`, `"currency"` hàng trăm nghìn lần/giây), tới **30–40% CPU** của cụm server bị đốt chỉ cho việc đóng gói/giải mã chữ, lại dễ sập ngầm khi 2 team lệch kiểu dữ liệu!',
      callouts: [
        { kind: 'key', title: 'Chi phí ẩn của JSON nội bộ', text: 'JSON rất tuyệt cho con người đọc ở biên ngoài, nhưng quá nặng nề cho hàng triệu cuộc gọi máy-tới-máy (East–West traffic) mỗi giây.' },
      ],
      visibleNodes: ['gw', 'order', 'pay'],
      highlight: ['order'],
      packets: [
        { from: 'order', to: 'pay', type: 'request', label: 'JSON 420 bytes (lặp key văn bản)' },
        { from: 'pay', to: 'order', type: 'error', label: 'Tốn CPU parse + lệch schema lúc chạy' },
      ],
      metrics: { 'Kích thước gói': '420 bytes', 'An toàn kiểu': 'Kiểm tra lúc runtime' },
    },
    {
      title: 'Bước 1 — Tư duy RPC: Gọi dịch vụ ở máy chủ khác tự nhiên như gọi hàm cục bộ',
      shortTitle: 'Mô hình RPC',
      phase: 'setup',
      body: 'Khác với REST nghĩ theo **Tài nguyên** (`/v1/payments`), **RPC (Remote Procedure Call)** nghĩ theo **Hành động / Hàm** (`PaymentService.Charge(req)`). Một lớp mã trung gian gọi là **Client Stub** tự lo toàn bộ việc đóng gói dữ liệu, mở mạng, gửi đi và giải mã kết quả — lập trình viên chỉ thấy đúng 1 dòng gọi hàm gọn gàng!',
      visibleNodes: ['order', 'pay'],
      highlight: ['order', 'pay'],
      packets: [
        { from: 'order', to: 'pay', type: 'request', label: 'paymentClient.Charge(ctx, req)' },
        { from: 'pay', to: 'order', type: 'response', label: 'ChargeResponse { success: true }' },
      ],
      metrics: { 'Mô hình': 'Remote Procedure Call', 'Trải nghiệm dev': 'Như gọi hàm cục bộ' },
    },
    {
      title: 'Bước 2 — File `.proto` là hợp đồng duy nhất sinh code cho mọi ngôn ngữ',
      shortTitle: 'File .proto',
      phase: 'setup',
      body: 'Hai đội Go (`Order`) và Java (`Payment`) ký chung một file `payment.proto`. Thay vì gửi tên trường dài dòng, mỗi trường được đánh 1 **số thẻ cố định (Field Tag)** `1`, `2`, `3`. Trình biên dịch `protoc` tự động sinh Client Stub cho Go và Server Interface cho Java — lệch 1 kiểu dữ liệu là báo lỗi **ngay lúc compile**!',
      callouts: [
        { kind: 'good', title: 'Đa ngôn ngữ không đau đầu', text: 'Viết 1 file `.proto` duy nhất → tự động sinh code chuẩn kiểu cho Go, Java, Rust, C#, Python, Node.js, C++.' },
      ],
      visibleNodes: ['order', 'pay', 'inv'],
      highlight: ['order', 'pay', 'inv'],
      packets: [
        { from: 'order', to: 'pay', type: 'event', label: 'Hợp đồng chung: payment.proto' },
        { from: 'order', to: 'inv', type: 'event', label: 'Hợp đồng chung: inventory.proto' },
      ],
      metrics: { 'Công cụ sinh code': 'protoc / buf', 'Phát hiện lệch': 'Ngay lúc biên dịch' },
    },
    {
      title: 'Bước 3 — Mã hóa nhị phân Protocol Buffers: Nhỏ hơn 5×, nhanh hơn 10× JSON',
      shortTitle: 'Nhị phân Wire',
      phase: 'solution',
      body: 'Khi truyền qua mạng, Protobuf **không hề gửi tên trường** `"amount_vnd"`. Nó chỉ gửi cặp nhị phân siêu gọn `[Tag + WireType][Giá trị nén Varint]`. Gói JSON 420 bytes co lại chỉ còn khoảng **65 bytes** (giảm 84% băng thông), và CPU không cần quét tìm dấu ngoặc kép hay chuyển chuỗi thành số nữa!',
      visibleNodes: ['order', 'envoy', 'pay'],
      highlight: ['order', 'pay'],
      packets: [
        { from: 'order', to: 'envoy', type: 'request', label: 'Protobuf 65B (Tag 1, 2, 3 nhị phân)' },
        { from: 'envoy', to: 'pay', type: 'request', label: 'Giải mã siêu tốc không tốn parse text' },
      ],
      metrics: { 'Dung lượng': '65 bytes (giảm 84%)', 'Tốc độ giải mã': 'Nhanh gấp 6–10×' },
    },
    {
      title: 'Bước 4 — Kiểu 1 (Unary RPC) trên HTTP/2 Multiplexing + Deadline Propagation',
      shortTitle: 'Unary + H2',
      phase: 'solution',
      body: 'gRPC bắt buộc chạy trên **HTTP/2**, nên hàng trăm lời gọi RPC chạy song song ghép kênh (**Multiplexing**) trên duy nhất 1 kết nối TCP bền bỉ. Đặc biệt, Gateway đặt **Deadline 300 ms** sẽ tự động lan truyền qua header `grpc-timeout` tới từng service sâu bên trong — hết giờ là hủy ngay chống treo dây chuyền!',
      visibleNodes: ['gw', 'order', 'envoy', 'pay'],
      highlight: ['gw', 'order', 'pay'],
      packets: [
        { from: 'gw', to: 'order', type: 'request', label: 'Deadline: 300 ms' },
        { from: 'order', to: 'envoy', type: 'request', label: 'Unary Charge (còn 250 ms)' },
        { from: 'envoy', to: 'pay', type: 'request', label: 'Xử lý trong hạn mức' },
        { from: 'pay', to: 'order', type: 'response', label: 'Protobuf 32B (Status: OK)' },
      ],
      metrics: { 'Tầng truyền tải': 'HTTP/2 Multiplexing', 'Deadline': 'Tự động lan truyền' },
    },
    {
      title: 'Bước 5 — Kiểu 2 & 3: Server Streaming và Client Streaming có sẵn trong gRPC',
      shortTitle: 'Server/Client',
      phase: 'solution',
      body: 'Nhờ khung nhị phân của HTTP/2, gRPC tích hợp sẵn streaming mà không cần dựng thêm giao thức ngoài:\n- **Server Streaming**: 1 request → Server đẩy liên tiếp nhiều gói (theo dõi tồn kho, bảng giá).\n- **Client Streaming**: Client đẩy liên tiếp nhiều mảnh (cảm biến IoT, upload chunk) → Server trả 1 tổng kết.',
      visibleNodes: ['order', 'envoy', 'inv'],
      highlight: ['inv'],
      packets: [
        { from: 'order', to: 'envoy', type: 'request', label: 'WatchStock(sku="IP16")' },
        { from: 'inv', to: 'envoy', type: 'event', label: 'Stream #1: còn 15 chiếc' },
        { from: 'envoy', to: 'order', type: 'event', label: 'Stream #2: còn 14 chiếc' },
      ],
      metrics: { 'Kết nối TCP': 'Vẫn chỉ 1 kết nối', 'Độ trễ sự kiện': '< 5 ms' },
    },
    {
      title: 'Bước 6 — Kiểu 4: Bidirectional Streaming — Cả hai bên gửi/nhận độc lập song song',
      shortTitle: 'Bi-di Stream',
      phase: 'solution',
      body: 'Cả Client lẫn Server cùng lúc mở 2 luồng gửi và nhận hoàn toàn độc lập trên cùng một kênh HTTP/2 (full-duplex). Ví dụ kinh điển: nhận diện giọng nói trực tiếp (đẩy âm thanh liên tục → trả văn bản tức thì) hoặc đồng bộ định vị tài xế và tính tuyến đường liên tục.',
      visibleNodes: ['order', 'envoy', 'inv'],
      highlight: ['order', 'inv'],
      packets: [
        { from: 'order', to: 'inv', type: 'request', label: 'Đẩy luồng tọa độ t1, t2, t3...' },
        { from: 'inv', to: 'order', type: 'response', label: 'Trả luồng tuyến đường r1, r2...' },
      ],
      metrics: { 'Chế độ': 'Full-Duplex HTTP/2', 'Ứng dụng': 'GPS, Voice AI, Trading' },
    },
    {
      title: 'Cái bẫy Production kinh điển: L4 TCP Load Balancer làm 1 Pod gánh 100% tải!',
      shortTitle: 'Bẫy L4 LB',
      phase: 'problem',
      body: 'Cảnh báo cực quan trọng khi chạy Kubernetes: Kubernetes `Service` mặc định chia tải ở **tầng L4 (theo kết nối TCP)**. Vì gRPC chỉ mở đúng **1 kết nối HTTP/2 sống lâu**, 100% lưu lượng sẽ dính chặt vào DUY NHẤT 1 Pod khiến nó chết ngạt còn 5 Pod kia 0% CPU! Giải pháp: đặt **L7 Proxy (Envoy/Istio)** chia tải theo từng HTTP/2 Stream!',
      callouts: [
        { kind: 'changed', title: 'Phải cân bằng tải ở tầng L7!', text: 'L4 LB chỉ chia khi mở kết nối TCP mới. Với gRPC, bắt buộc dùng L7 Proxy (Envoy, Linkerd, NGINX gRPC) hoặc Client-side Load Balancing.' },
      ],
      visibleNodes: ['order', 'envoy', 'pay', 'inv'],
      highlight: ['envoy'],
      packets: [
        { from: 'order', to: 'envoy', type: 'request', label: '1 TCP chứa 500 HTTP/2 Streams' },
        { from: 'envoy', to: 'pay', type: 'request', label: 'Chia 250 streams sang Pod A' },
        { from: 'envoy', to: 'inv', type: 'request', label: 'Chia 250 streams sang Pod B' },
      ],
      metrics: { 'L4 TCP LB': 'Lệch tải 100% vào 1 Pod', 'L7 Envoy LB': 'Chia đều theo từng Stream' },
    },
    {
      title: 'Tổng kết: Kiến trúc lai kinh điển — REST/GraphQL ngoài cửa, gRPC bên trong!',
      shortTitle: 'REST + gRPC',
      phase: 'recap',
      body: 'Trình duyệt web không phơi bày tầng HTTP/2 Trailers cho JavaScript nên không gọi gRPC thuần được (trừ khi qua lớp dịch `gRPC-Web` hoặc `ConnectRPC`). Do đó mô hình chuẩn mực nhất trong ngành là: **REST/GraphQL** giữa Web/Mobile ↔ API Gateway, và **gRPC + Protobuf** siêu tốc giữa các Microservices bên trong!',
      callouts: [
        { kind: 'myth', title: 'Đừng cực đoan 1 công nghệ', text: 'gRPC không thay thế REST ở biên ngoài hay Public API — hai giao thức sinh ra để bổ trợ hoàn hảo cho nhau.' },
      ],
      visibleNodes: ['browser', 'gw', 'order', 'envoy', 'pay', 'inv'],
      packets: [
        { from: 'browser', to: 'gw', type: 'request', label: 'HTTPS REST / GraphQL' },
        { from: 'gw', to: 'order', type: 'request', label: 'Chuyển tiếp vào mạng nội bộ' },
        { from: 'order', to: 'envoy', type: 'request', label: 'gRPC Protobuf siêu tốc' },
        { from: 'envoy', to: 'pay', type: 'request', label: 'Stream phân tải đều' },
      ],
      metrics: { 'Biên ngoài (North-South)': 'REST / GraphQL', 'Nội bộ (East-West)': 'gRPC + HTTP/2' },
    },
  ],
  theory: {
    intro:
      '**gRPC** (Google Remote Procedure Call — dự án tốt nghiệp của CNCF) kết hợp 3 mảnh ghép tối ưu nhất của mạng phân tán hiện đại: mô hình gọi hàm **RPC**, định dạng nhị phân **Protocol Buffers (Protobuf)** định kiểu chặt, và tầng truyền tải ghép kênh **HTTP/2**.',
    beginnerAnalogy: {
      headline: 'JSON giống "Gửi thư tay viết đủ câu chữ", còn gRPC/Protobuf giống "Gửi mật mã điện báo trên đường dây nóng 24/7"!',
      story:
        '- **REST + JSON**: Mỗi khi bộ phận Kho gọi sang Kế toán, nhân viên viết nguyên tờ thư rõ ràng: `"Mã đơn hàng: 42, Số lượng: 5, Thành tiền: 500000"`. Người đọc bên kia dễ hiểu bằng mắt thường, nhưng nếu mỗi giây gửi 100.000 bức thư thì vừa tốn núi giấy vừa mất công đọc tách chữ!\n- **gRPC + Protobuf**: Hai phòng ban thống nhất sẵn một **quyển bảng mã cố định (`.proto`)**: thẻ số `1` luôn là mã đơn, thẻ số `2` luôn là số lượng, thẻ số `3` luôn là thành tiền. Từ đó trở đi, Kho chỉ bấm chuỗi điện báo nhị phân siêu ngắn `[1: 42, 2: 5, 3: 500000]` trên một **đường dây nóng mở sẵn 24/7 (HTTP/2)** cho phép truyền hàng trăm tin song song.\n- Có một quy tắc sống còn với quyển bảng mã: nếu sau này bỏ thẻ số `2`, bạn **TUYỆT ĐỐI không được dùng lại số `2`** cho mục mới (`reserved 2;`), kẻo phòng Kế toán bản cũ tưởng nhầm tiền lương là số lượng hàng!\n- Và để chia việc đều cho 5 nhân viên Kế toán trên cùng 1 đường dây nóng, bạn phải đặt một **tổng đài viên thông minh (L7 Envoy Proxy)** biết bóc từng cuộc gọi nhỏ ra chia đều thay vì nối cứng cả đường dây vào duy nhất 1 người!',
      mapping: [
        { realLife: 'Quyển bảng mã đánh số 1, 2, 3 chung giữa hai phòng ban', techConcept: 'File `.proto` (Protobuf Schema)', meaning: 'Đánh số thẻ (Field Tag) cố định để khỏi truyền tên trường văn bản lặp đi lặp lại.' },
        { realLife: 'Chuỗi mật mã điện báo nhị phân ngắn tủn', techConcept: 'Protocol Buffers Wire Format', meaning: 'Giảm 3–5× kích thước gói tin và tăng tốc 5–10× việc đóng gói/giải mã.' },
        { realLife: 'Đường dây nóng 24/7 truyền nhiều cuộc song song', techConcept: 'HTTP/2 Multiplexing & Streaming', meaning: 'Hàng trăm lời gọi RPC và 4 kiểu streaming chạy đồng thời trên 1 kết nối TCP.' },
        { realLife: 'Thư ký tự quay số khi bạn chỉ nói "Gọi Kế toán tính tiền"', techConcept: 'Generated Client Stub', meaning: 'Mã nguồn sinh tự động cho đa ngôn ngữ, gọi hàm từ xa tự nhiên như hàm cục bộ.' },
        { realLife: 'Tổng đài viên chia từng cuộc gọi nhỏ ra 5 bàn làm việc', techConcept: 'L7 Load Balancer (Envoy / Istio)', meaning: 'Khắc phục bẫy dính 1 Pod của L4 TCP Load Balancer trên Kubernetes.' },
      ],
    },
    sections: [
      {
        heading: '1. Cấu trúc file `.proto`, Field Tag & 4 kiểu RPC cốt lõi của gRPC',
        paragraphs: [
          'Mọi hệ thống gRPC bắt đầu từ file `.proto` (chuẩn `proto3`). Trình biên dịch `protoc` (hoặc công cụ hiện đại `buf`) đọc file này để tự sinh mã nguồn dữ liệu và Client/Server Stub cho hơn 12 ngôn ngữ lập trình. Hãy chú ý từ khóa `stream` định nghĩa đủ 4 kiểu giao tiếp và từ khóa `reserved` bảo vệ tương thích ngược:',
        ],
        code: {
          language: 'protobuf',
          caption: 'payment.proto — Khai báo đầy đủ 4 kiểu RPC và khóa số thẻ cũ bằng reserved',
          content: `syntax = "proto3";
package shop.payment.v1;

message ChargeRequest {
  reserved 4;                    // KHÓA vĩnh viễn số thẻ 4 đã xóa, cấm tái sử dụng!
  reserved "legacy_card_code";

  string order_id = 1;           // Tag 1..15 chỉ tốn ĐÚNG 1 byte trên đường truyền!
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

  // 2. Server Streaming: 1 request → luồng nhiều response liên tiếp
  rpc WatchPaymentEvents (ChargeRequest) returns (stream ChargeResponse);

  // 3. Client Streaming: luồng nhiều request → 1 response tổng hợp
  rpc UploadReceiptChunks (stream ChargeRequest) returns (ChargeResponse);

  // 4. Bidirectional Streaming: 2 luồng gửi/nhận độc lập song song
  rpc LiveSettlement (stream ChargeRequest) returns (stream ChargeResponse);
}`,
        },
        bullets: [
          '**Mẹo tối ưu Field Tag**: Các số thẻ từ `1` đến `15` chỉ tốn **1 byte** để mã hóa cả số thẻ lẫn kiểu dữ liệu (từ `16` đến `2047` tốn 2 byte). Vì vậy hãy dành các số `1..15` cho những trường xuất hiện thường xuyên nhất!',
          '**Không bao giờ đổi số thẻ hoặc kiểu dữ liệu của trường đang chạy Production**: Trong Protobuf, danh tính thật của một trường trên dây mạng là **số thẻ (Tag)** chứ không phải tên biến!',
        ],
      },
      {
        heading: '2. Cách Protobuf nén nhị phân nhỏ gấp 5 lần JSON (Wire Format)',
        paragraphs: [
          'Trong JSON, đối tượng `{"order_id": "ord_99", "amount_vnd": 150000}` tốn tới **44 bytes** vì phải gửi cả dấu ngoặc, dấu nháy kép, tên khóa `"order_id"`, `"amount_vnd"` và từng chữ số dạng ký tự ASCII.',
          'Trong Protobuf, bộ mã hóa chỉ gửi **Tag** (số nguyên nhỏ) + **Wire Type** + dữ liệu nén **Varint** (số nhỏ chỉ tốn 1–3 byte thay vì 8 byte cố định) → toàn bộ gói tin thu gọn còn khoảng **12 bytes**, và máy nhận đọc thẳng từng byte theo chỉ số thẻ mà không cần bộ phân tích cú pháp chuỗi (text parser)!',
        ],
      },
      {
        heading: '3. So sánh toàn diện: REST/JSON vs gRPC/Protobuf',
        paragraphs: [
          'Đặt REST và gRPC cạnh nhau cho thấy rõ vì sao chúng thống trị ở hai tầng hoàn toàn khác nhau của một hệ thống lớn:',
        ],
        table: {
          headers: ['Tiêu chí', 'REST (HTTP/1.1 hoặc HTTP/2 + JSON)', 'gRPC (Bắt buộc HTTP/2 + Protobuf)'],
          rows: [
            ['Định dạng gói tin', 'Văn bản JSON/UTF-8 — con người đọc trực tiếp được', 'Nhị phân Protobuf — nhỏ hơn 3–5×, giải mã nhanh 5–10×'],
            ['Hợp đồng dữ liệu', 'Tùy chọn (OpenAPI viết rời bên ngoài)', 'Bắt buộc (`.proto`), kiểm tra kiểu chặt ngay lúc biên dịch'],
            ['Hỗ trợ Streaming', 'Hạn chế (phải thêm SSE hoặc WebSocket riêng)', '4 kiểu Streaming tích hợp nguyên bản trên HTTP/2'],
            ['Hỗ trợ trình duyệt Web', '100% nguyên bản qua `fetch`', 'Không gọi trực tiếp được — cần proxy `gRPC-Web` hoặc `ConnectRPC`'],
            ['Cân bằng tải (LB)', 'Cả L4 (TCP) và L7 đều hoạt động dễ dàng', 'L4 TCP bị **dính 1 Pod** → bắt buộc L7 LB (Envoy/Istio) hoặc Client-side LB'],
            ['Vị trí tối ưu nhất', 'Public API, Web/Mobile biên ngoài, nội dung cần CDN Cache', 'Giao tiếp nội bộ Microservices (East–West), IoT, Streaming độ trễ thấp'],
          ],
        },
      },
      {
        heading: '4. gRPC Deadline Propagation & Các mã trạng thái gRPC chuẩn',
        paragraphs: [
          'Khác với HTTP dùng 200/404/500, gRPC định nghĩa 16 mã trạng thái chuẩn hóa riêng (gửi trong HTTP/2 Trailer `grpc-status`): `OK (0)`, `INVALID_ARGUMENT (3)`, `DEADLINE_EXCEEDED (4)`, `NOT_FOUND (5)`, `PERMISSION_DENIED (7)`, `UNAVAILABLE (14)` (an toàn để retry với exponential backoff!).',
          'Một trong những "siêu năng lực" lớn nhất của gRPC trong hệ thống phân tán là **Deadline Propagation**: khi API Gateway đặt tổng thời hạn 300 ms cho một request đi qua chuỗi `Gateway → Order → Payment → Bank`, thời gian còn lại tự động được truyền qua header `grpc-timeout`.',
          'Nếu Order tốn 120 ms, Payment chỉ nhận 180 ms. Hết 300 ms, toàn bộ nhánh phía sau nhận tín hiệu `CANCELLED` và lập tức dừng câu SQL/tính toán thừa, cứu cả hệ thống khỏi hiệu ứng sập dây chuyền (Cascading Failure)!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Bẫy Load Balancing tầng L4 với gRPC trên Kubernetes làm 1 Pod gánh 100% tải',
        scenario: 'Bạn scale `PaymentService` từ 1 lên 6 Pod phía sau Kubernetes `ClusterIP Service` mặc định (cân bằng tải theo kết nối TCP ở tầng L4). `OrderService` mở duy nhất 1 kết nối HTTP/2 sống lâu và dồn 5.000 RPC/giây vào đó.',
        impact: '100% lưu lượng dồn vào đúng 1 Pod khiến Pod đó quá tải CPU 100% và chết OOM, trong khi 5 Pod mới bật vẫn nằm yên ở 0% tải!',
        mitigation: 'Triển khai **L7 Load Balancer hiểu HTTP/2** (như Envoy Proxy, Istio/Linkerd Service Mesh, NGINX gRPC) hoặc dùng **Client-side Load Balancing** (`round_robin` kèm Kubernetes Headless Service) để chia tải theo từng HTTP/2 Request/Stream.',
      },
      {
        title: 'Tái sử dụng Field Tag cũ trong file `.proto` gây hỏng dữ liệu ngầm trên Production',
        scenario: 'Lập trình viên xóa trường `string phone = 2;` rồi tiện tay gán lại số `2` cho trường mới `int64 balance_vnd = 2;` mà không khai báo `reserved`.',
        impact: 'Service phiên bản cũ đang chạy song song khi Rolling Update vẫn gửi chuỗi `"0901234567"` vào thẻ số `2`; Service bản mới giải mã nhị phân ra một số nguyên rác làm sai lệch số dư ví khách hàng!',
        mitigation: 'TUYỆT ĐỐI không tái sử dụng Field Tag đã xóa. Luôn khai báo `reserved 2; reserved "phone";` và chạy công cụ `buf breaking` trong CI để chặn đứng mọi thay đổi phá vỡ tương thích nhị phân.',
      },
      {
        title: 'Gọi trực tiếp gRPC từ trình duyệt web bị chặn vì thiếu HTTP/2 Trailers',
        scenario: 'Đội Frontend muốn gọi thẳng gRPC Server từ trình duyệt Chrome bằng `fetch()` để "bỏ qua API Gateway cho nhanh".',
        impact: 'Trình duyệt không phơi bày quyền kiểm soát khung nhị phân HTTP/2 và đặc biệt là **HTTP/2 Trailers** (nơi gRPC gửi `grpc-status` ở cuối response) cho JavaScript, nên trình duyệt không thể nói chuyện trực tiếp với gRPC thuần.',
        mitigation: 'Đặt **Envoy Proxy (`gRPC-Web`)** hoặc dùng giao thức hiện đại **ConnectRPC** ở giữa để dịch sang định dạng trình duyệt hiểu được, hoặc giữ chuẩn REST/GraphQL ở API Gateway biên ngoài.',
      },
      {
        title: 'Nhầm lẫn giữa giá trị "không gửi" và giá trị mặc định `0 / "" / false` trong `proto3`',
        scenario: 'Trong `proto3`, mọi trường nguyên thủy đều mặc định bằng `0`, `""` hoặc `false` nếu không được gán. Nếu bạn làm API `UpdateProduct` nhận `int64 price = 2;` và client không gửi `price` vì chỉ muốn đổi tên, Server đọc thấy `price == 0` rồi ghi đè giá sản phẩm về **0 đồng**!',
        impact: 'Sản phẩm bị bán miễn phí 0 đồng hàng loạt gây thiệt hại tài chính nặng nề.',
        mitigation: 'Dùng từ khóa **`optional int64 price = 2;`** (hỗ trợ lại từ proto3.15+) để kiểm tra rõ `has_price()`, hoặc dùng **`google.protobuf.FieldMask`** ghi rõ danh sách đúng những trường được phép cập nhật.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Quản lý Timeout trong chuỗi gọi Microservices',
        junior: 'Không đặt Timeout/Deadline khi gọi gRPC Client; khi 1 service sâu bên trong bị treo Database, toàn bộ 6 service phía trước bị giữ kết nối tới khi cạn sạch luồng (Cascading Failure).',
        senior: 'Luôn ép đặt **gRPC Deadline** ngay từ API Gateway và cho phép lan truyền tự động qua mọi hop (`context.WithTimeout` trong Go). Đồng thời cấu hình retry có giới hạn chỉ cho các mã lỗi tạm thời (`UNAVAILABLE`) trên thao tác Idempotent.',
      },
      {
        topic: 'Debug và kiểm thử gRPC trên môi trường Dev/Staging',
        junior: 'Bật `curl` thường gửi thử thấy ra chuỗi nhị phân loằng ngoằng không đọc được rồi kết luận "gRPC không debug được".',
        senior: 'Bật **gRPC Server Reflection** ở môi trường Dev/Staging (tắt ở Production nếu không cần), kết hợp dùng `grpcurl`, Postman gRPC hoặc `Buf Studio` để gửi request dạng JSON trực quan hệt như REST.',
      },
      {
        topic: 'Quản lý file `.proto` dùng chung giữa nhiều repository',
        junior: 'Copy–paste thủ công file `.proto` qua Zalo/Slack sang từng repo Go, Java, Python — sau 2 tháng mỗi nơi một phiên bản lệch nhau hoàn toàn.',
        senior: 'Quản lý tập trung `.proto` trong 1 repo hợp đồng chuẩn (hoặc **Buf Schema Registry**), tự động lint + kiểm tra `buf breaking` trong CI và phát hành package Stub đã biên dịch theo phiên bản ngữ nghĩa (SemVer).',
      },
    ],
    myths: [
      {
        myth: 'gRPC sẽ sớm thay thế hoàn toàn REST cho mọi API web và Public API.',
        truth:
          'Không! REST vẫn là vua cho **Public API** (đối tác bên ngoài test ngay được bằng `curl.exe`/trình duyệt mà không cần compile `.proto`), cho trình duyệt web và cho nội dung cần cache trên CDN. Trong thực tế doanh nghiệp, REST và gRPC **song hành bổ trợ lẫn nhau**.',
      },
      {
        myth: 'gRPC không chạy được trên mạng HTTP chuẩn nên bị tường lửa chặn hết.',
        truth:
          'gRPC chạy 100% trên nền **HTTP/2 tiêu chuẩn** (cổng 443 với TLS, header `content-type: application/grpc`). Tuy nhiên các proxy cũ chỉ hỗ trợ HTTP/1.1 sẽ không hiểu gRPC — cần đảm bảo hạ tầng trung gian bật hỗ trợ HTTP/2.',
      },
      {
        myth: 'Đã dùng Protobuf thì đổi tên biến trong file `.proto` sẽ làm hỏng các service bản cũ đang chạy.',
        truth:
          'Trên đường truyền nhị phân, Protobuf chỉ dùng **Field Tag (số thẻ `1, 2, 3`)**, không dùng tên biến! Vì vậy đổi tên biến (ví dụ `amt` → `amount_vnd`) vẫn **tương thích ngược ở tầng nhị phân** (chỉ ảnh hưởng JSON mapping và tên thuộc tính lúc compile code mới). Ngược lại, **đổi số thẻ** mới là thảm họa phá vỡ tương thích!',
      },
    ],
    references: [
      { label: 'gRPC Official Documentation — Core Concepts, Architecture & Lifecycle', url: 'https://grpc.io/docs/what-is-grpc/core-concepts/' },
      { label: 'Protocol Buffers Language Guide (proto3) & Wire Encoding', url: 'https://protobuf.dev/programming-guides/proto3/' },
      { label: 'Kubernetes Blog — gRPC Load Balancing on Kubernetes without Tears', url: 'https://kubernetes.io/blog/2018/11/07/grpc-load-balancing-on-kubernetes-without-tears/' },
      { label: 'gRPC Deadlines — Google Official Best Practices', url: 'https://grpc.io/blog/deadlines/' },
    ],
  },
  realWorld: [
    {
      app: 'Grab & Gojek Super App',
      tag: 'Microservices đa ngôn ngữ siêu tốc',
      title: 'Hàng trăm dịch vụ Go, Java và Python giao tiếp bằng gRPC',
      story:
        'Khi bạn bấm đặt một chuyến xe Grab, yêu cầu từ điện thoại đi qua API Gateway (REST/HTTPS) rồi lập tức kích hoạt hàng loạt cuộc gọi nội bộ: tính cước động (Pricing), tìm tài xế gần nhất (Matching), kiểm tra ví (Payment) và chấm điểm chống gian lận (Fraud). Toàn bộ lưu lượng Đông–Tây (East–West traffic) giữa hàng trăm dịch vụ này chạy trên **gRPC + Protobuf**, giúp cắt giảm mạnh độ trễ nối tầng và giữ hợp đồng dữ liệu chặt chẽ giữa hàng trăm kỹ sư thuộc nhiều quốc gia.',
      takeaway: 'Càng nhiều microservice giao tiếp chéo đa ngôn ngữ, lợi ích về tốc độ và Type-Safety lúc biên dịch của gRPC càng áp đảo.',
    },
    {
      app: 'Netflix & Uber (Envoy + gRPC)',
      tag: 'L7 Load Balancing & Deadline',
      title: 'Vận hành hàng triệu cuộc gọi gRPC mỗi giây không bị lệch tải hay sập dây chuyền',
      story:
        'Ở quy mô hàng triệu request/giây, cả Netflix lẫn Uber đều chạy hạ tầng gRPC kết hợp chặt với **Envoy Proxy (Service Mesh)** ở tầng L7 để phân bổ đều từng HTTP/2 stream tới hàng nghìn container. Đồng thời, mọi yêu cầu đi vào hệ thống đều mang theo **Deadline** nghiêm ngặt giúp ngăn chặn một dịch vụ nhỏ bị chậm kéo sập toàn bộ cụm máy chủ phía trước.',
      takeaway: 'Triển khai gRPC ở quy mô lớn luôn đi kèm bộ đôi sống còn: L7 Load Balancing + Deadline Propagation.',
    },
    {
      app: 'Google Cloud & Hệ thống thanh toán/kho vận nội địa',
      tag: 'Biên ngoài REST, Nội bộ gRPC',
      title: 'Tự động sinh đồng thời REST Gateway và gRPC từ 1 file `.proto`',
      story:
        'Nhiều hệ thống Cloud (như Google Cloud APIs) và các nền tảng fintech/thương mại điện tử lớn viết đặc tả lõi bằng `.proto` rồi dùng **gRPC-Gateway / Envoy JSON Transcoding**: đối tác bên ngoài gọi `POST /v1/orders` bằng JSON bình thường, Envoy tự động dịch ngay thành gói nhị phân Protobuf bắn thẳng vào các microservice gRPC phía sau mà đội Backend không phải viết code 2 lần!',
      takeaway: 'Bạn hoàn toàn có thể hưởng cả hai thế giới: tiện lợi REST cho người ngoài và tốc độ gRPC cho nội bộ từ duy nhất một bản đặc tả `.proto`.',
    },
  ],
  lab: {
    summary: 'Thực hành đo trực tiếp độ cồng kềnh của tên khóa JSON trên Windows PowerShell, sau đó dùng công cụ `grpcurl` (hoặc Postman hỗ trợ gRPC) để khám phá schema qua Server Reflection và gọi thử Unary RPC tới máy chủ công khai `grpcb.in:9001`.',
    tools: ['Windows PowerShell', 'grpcurl (cài qua winget/scoop) hoặc Postman gRPC'],
    steps: [
      {
        title: 'Bước 1: Tự đo dung lượng gói JSON để thấy chi phí lặp tên trường',
        instruction: 'Chạy lệnh PowerShell sau để đo số byte của 1 bản tin đơn hàng dạng JSON (so với khoảng 14–18 byte khi mã hóa nhị phân Protobuf không mang tên trường).',
        command: '[Text.Encoding]::UTF8.GetByteCount(\'{"order_id":"ord_9981","amount_vnd":450000,"currency":"VND"}\')',
        expectedOutput: '60',
        tip: 'Riêng phần tên khóa `"order_id"`, `"amount_vnd"`, `"currency"` cùng dấu ngoặc đã chiếm hơn 65% tổng dung lượng 60 bytes — nếu lặp 100.000 gói/giây sẽ tốn hàng trăm MB băng thông thừa!',
      },
      {
        title: 'Bước 2: Liệt kê các Service đang mở trên gRPC server công khai bằng Reflection',
        instruction: 'Chạy `grpcurl` kết nối TLS tới máy chủ thử nghiệm `grpcb.in:9001` để khám phá toàn bộ danh sách service (tương tự xem mục lục API).',
        command: 'grpcurl grpcb.in:9001 list',
        expectedOutput: 'addsvc.Add\ngrpc.reflection.v1alpha.ServerReflection\nhello.HelloService\n...',
        tip: 'Nếu máy Windows chưa cài `grpcurl`, bạn có thể cài nhanh bằng `winget install fullstorydev.grpcurl` hoặc dùng trực tiếp Postman → New → gRPC Request!',
      },
      {
        title: 'Bước 3: Xem hợp đồng `.proto` của `hello.HelloService` trực tiếp từ Server',
        instruction: 'Dùng lệnh `describe` của `grpcurl` để đọc định nghĩa các hàm RPC và kiểu message `HelloRequest`/`HelloResponse` mà server đang công bố.',
        command: 'grpcurl grpcb.in:9001 describe hello.HelloService',
        expectedOutput: 'hello.HelloService is a service:\nservice HelloService {\n  rpc BidiHello ( stream .hello.HelloRequest ) returns ( stream .hello.HelloResponse );\n  rpc LotsOfGreetings ( stream .hello.HelloRequest ) returns ( .hello.HelloResponse );\n  rpc LotsOfReplies ( .hello.HelloRequest ) returns ( stream .hello.HelloResponse );\n  rpc SayHello ( .hello.HelloRequest ) returns ( .hello.HelloResponse );\n}',
        tip: 'Nhìn kỹ 4 hàm trên: bạn thấy đủ cả 4 kiểu RPC của gRPC (`Unary`, `Server Streaming`, `Client Streaming`, `Bidirectional Streaming`) ngay trên 1 service!',
      },
      {
        title: 'Bước 4: Gọi thử Unary RPC `SayHello` qua HTTP/2 + Protobuf',
        instruction: 'Truyền dữ liệu JSON đầu vào cho `grpcurl` — công cụ sẽ tự dịch sang nhị phân Protobuf, gửi qua HTTP/2 rồi giải mã kết quả về JSON cho bạn đọc.',
        command: 'grpcurl -d "{\\"greeting\\": \\"Xin chao gRPC\\"}" grpcb.in:9001 hello.HelloService/SayHello',
        expectedOutput: '{\n  "reply": "hello Xin chao gRPC"\n}',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong file `.proto` đang chạy trên Production, đổi tên biến thì vẫn chạy tương thích nhị phân nhưng đổi **số thẻ (Field Tag)** lại có thể phá hỏng dữ liệu ngầm?',
      'Vì sao Kubernetes `Service` mặc định (cân bằng tải tầng L4 TCP) lại khiến 1 Pod gRPC gánh 100% tải dù bạn đã scale lên 6 Pod?',
      'Trong `proto3`, vì sao gửi một message `UpdateProduct` thiếu trường `price` có thể vô tình đặt giá sản phẩm về `0 đồng` nếu không dùng `optional` hoặc `FieldMask`?',
    ],
  },
  quiz: [
    {
      id: 'm4-04-q1',
      kind: 'single',
      prompt: 'Yếu tố cốt lõi nào giúp Protocol Buffers (Protobuf) truyền qua mạng nhỏ gọn hơn JSON rất nhiều?',
      options: [
        'Tự động nén toàn bộ chuỗi văn bản bằng thuật toán Brotli và xóa bỏ mọi trường có giá trị số nguyên',
        'Mã hóa nhị phân dùng số thẻ Field Tag và Varint thay vì lặp lại tên chuỗi của từng trường',
        'Loại bỏ tiêu đề TCP/IP và HTTP/2 để truyền thẳng phần thân dữ liệu',
        'Chuyển đổi toàn bộ cấu trúc đối tượng lồng nhau thành một bảng mảng phẳng không cần lược đồ cố định',
      ],
      correctIndex: 1,
      explanation: 'Protobuf sử dụng mã hóa nhị phân với Field Tag + nén Varint thay vì gửi lặp tên khóa văn bản và dấu ngoặc như JSON, giúp giảm 3–5× kích thước và tăng tốc 5–10× việc giải mã.',
    },
    {
      id: 'm4-04-q2',
      kind: 'single',
      prompt: 'gRPC chạy bắt buộc trên nền tảng giao thức truyền tải nào để đạt được Multiplexing và Streaming 2 chiều?',
      options: ['HTTP/1.0', 'HTTP/1.1', 'HTTP/2', 'WebSocket'],
      correctIndex: 2,
      explanation: 'gRPC dựa chặt vào HTTP/2 để tận dụng Binary Framing, Header Compression (HPACK), HTTP/2 Trailers (`grpc-status`) và Multiplexing nhiều stream song song trên 1 kết nối TCP.',
    },
    {
      id: 'm4-04-q3',
      kind: 'incident',
      context: 'Đội bạn scale `PricingService` (dùng gRPC) từ 1 lên 6 Pod trên Kubernetes để đón Flash Sale. Khi lưu lượng tăng vọt, dashboard cho thấy đúng 1 Pod chạy 100% CPU rồi crash liên tục, còn 5 Pod mới bật vẫn đứng yên ở 0% CPU!',
      prompt: 'Nguyên nhân gốc rễ và cách khắc phục chuẩn nhất là gì?',
      options: [
        'Do 5 Pod mới chưa biên dịch xong `.proto` nên Kubernetes loại khỏi cụm',
        'Do L4 TCP LB dính 1 kết nối HTTP/2 vào 1 Pod → cần chuyển sang L7 LB (Envoy/Istio) chia theo Stream',
        'Do đặc tả HTTP/2 chỉ cho phép mỗi client gRPC kết nối cố định tới 1 Pod đích để bảo toàn thứ tự gói tin',
        'Do thiếu cấu hình Deadline Propagation trên API Gateway khiến các yêu cầu quá hạn dồn về đúng Pod đầu tiên',
      ],
      correctIndex: 1,
      explanation: 'L4 Load Balancer chỉ chia tải mỗi khi có *kết nối TCP mới*. Vì gRPC tái sử dụng 1 kết nối TCP HTTP/2 cho hàng chục nghìn lời gọi RPC, bắt buộc phải cân bằng tải ở tầng L7 (theo từng Request/Stream).',
    },
    {
      id: 'm4-04-q4',
      kind: 'incident',
      context: 'Một kỹ sư viết RPC `UpdateProduct(UpdateProductRequest)` bằng `proto3` có 2 trường `string name = 1; int64 price_vnd = 2;`. Khi đội kho gọi hàm này chỉ gán `name = "Áo thun Cotton"` (không gán `price_vnd`), toàn bộ sản phẩm vừa sửa tên bỗng nhiên bị biến thành giá **0 đồng** trên sàn!',
      prompt: 'Tại sao sự cố này xảy ra và cách thiết kế `.proto` chuẩn để phòng tránh là gì?',
      options: [
        'Do lỗi mạng khi truyền nhị phân khiến bộ giải mã tự điền giá trị `0`',
        'Do trường `proto3` bỏ trống mặc định là `0` → cần dùng `optional` hoặc `FieldMask`',
        'Do kiểu `int64` trong Protobuf không hỗ trợ lưu giá trị tiền tệ lớn hơn 100.000 mà phải dùng kiểu `string`',
        'Do hàm RPC dùng kiểu Unary thay vì Client Streaming nên server không thể bỏ qua các trường không truyền lên',
      ],
      correctIndex: 1,
      explanation: 'Trong `proto3`, mọi kiểu số không truyền mặc định là `0`. Để cập nhật từng phần (giống `PATCH`), bắt buộc dùng `optional` (kiểm tra sự hiện diện `has_price_vnd()`) hoặc kèm `google.protobuf.FieldMask`.',
    },
    {
      id: 'm4-04-q5',
      kind: 'single',
      prompt: 'Trong 4 kiểu RPC của gRPC, kiểu nào phù hợp nhất cho bài toán "Một thiết bị cảm biến IoT đẩy liên tục 1.000 mẫu đo nhiệt độ lên Server rồi nhận về duy nhất 1 báo cáo tổng kết"?',
      options: [
        'Unary RPC',
        'Server Streaming RPC',
        'Client Streaming RPC',
        'Bidirectional Streaming RPC',
      ],
      correctIndex: 2,
      explanation: 'Client Streaming RPC (`rpc SendMetrics (stream Sample) returns (Summary)`) cho phép Client gửi liên tục luồng dữ liệu và nhận 1 phản hồi tổng kết khi kết thúc.',
    },
    {
      id: 'm4-04-q6',
      kind: 'single',
      prompt: 'Khi xóa một trường cũ khỏi file `.proto` đang chạy trên Production, thao tác nào là BẮT BUỘC để bảo vệ tương thích ngược nhị phân?',
      options: [
        'Gán ngay số thẻ Field Tag vừa xóa cho trường mới nhất để giữ dãy số thứ tự liên tục và tối ưu 1 byte',
        'Khóa vĩnh viễn số thẻ và tên trường cũ bằng từ khóa `reserved` để cấm tái sử dụng',
        'Tăng phiên bản từ `proto3` lên `proto4` rồi biên dịch lại service',
        'Bật thêm `gRPC Server Reflection` trên Production để các client cũ tự tải lại bản `.proto` mới nhất',
      ],
      correctIndex: 1,
      explanation: 'Tái sử dụng Field Tag cũ khiến service bản cũ và bản mới giải mã sai kiểu dữ liệu nhị phân. Khai báo `reserved` khóa chặt số thẻ đó ngay từ thời điểm biên dịch.',
    },
  ],
  interview: [
    {
      question: 'Tại sao trình duyệt web không gọi trực tiếp được gRPC thuần mà phải đi qua `gRPC-Web` hoặc REST/GraphQL API Gateway?',
      answer:
        'Vì đặc tả gRPC chuẩn phụ thuộc chặt vào quyền điều khiển ở tầng khung nhị phân HTTP/2 — đặc biệt là **HTTP/2 Trailers** (nơi server gửi mã kết quả `grpc-status` và `grpc-message` ở cuối luồng sau khi dữ liệu đã truyền xong). Các API trình duyệt (`fetch` / `XMLHttpRequest`) không phơi bày tầng HTTP/2 framing và Trailers này cho JavaScript. Vì thế cần lớp dịch như Envoy `gRPC-Web`, `ConnectRPC`, hoặc giữ REST/GraphQL ở API Gateway biên ngoài.',
    },
    {
      question: 'Cơ chế **Deadline Propagation** của gRPC hoạt động như thế nào và tại sao nó là vũ khí sống còn chống Cascading Failure?',
      answer:
        'Khi điểm vào (API Gateway) đặt deadline tổng là 300 ms, gRPC truyền thời gian còn lại qua header `grpc-timeout` sang Service A → Service B → Service C. Nếu Service A đã tiêu tốn 120 ms, Service B tự động chỉ còn 180 ms. Ngay khi hết 300 ms, toàn bộ chuỗi dịch vụ phía sau lập tức nhận tín hiệu hủy (`CANCELLED`) để dừng ngay câu SQL/xử lý thừa và giải phóng thread/connection — tránh việc hàng nghìn request đã quá hạn tiếp tục làm tắc nghẽn hệ thống.',
    },
    {
      question: 'Trong thiết kế hệ thống quy mô lớn, bạn kết hợp REST, GraphQL và gRPC ở những tầng nào để tận dụng tối đa điểm mạnh của từng công nghệ?',
      answer:
        'Kiến trúc phân lớp thực dụng nhất: **(1) Public API / Đối tác bên ngoài / Nội dung đọc nhiều cần CDN Cache** → dùng **REST Level 2 + OpenAPI + RFC 9457**; **(2) Lớp BFF hướng ra đa thiết bị (Web, iOS, Android, TV)** cần tổng hợp dữ liệu linh hoạt → dùng **GraphQL Federation** (kèm DataLoader + Cost Limit); **(3) Giao tiếp nội bộ Đông–Tây giữa các Microservices đa ngôn ngữ** cần độ trễ thấp, hợp đồng chặt và Streaming → dùng **gRPC + Protobuf + L7 Envoy Proxy**.',
    },
  ],
  deliverable: {
    title: 'Thiết kế file `tracking.proto` & kiến trúc triển khai cho hệ thống theo dõi giao hàng',
    brief: `Bạn thiết kế dịch vụ \`TrackingService\` (gRPC / \`proto3\`) cho hệ thống giao hàng thời gian thực gồm:
1) Message \`LocationPoint\` (\`driver_id\`, \`lat\`, \`lng\`, \`timestamp_ms\`), biết rằng trước đây từng có trường \`legacy_zone_code = 5\` nay đã bỏ — hãy bảo vệ tương thích ngược đúng chuẩn.
2) Một **Client Streaming RPC** để cổng tiếp nhận đẩy liên tục tọa độ của tài xế trong suốt chuyến đi và nhận về \`TripSummary\`.
3) Một **Server Streaming RPC** để dịch vụ phía khách hàng nhận luồng vị trí tài xế theo thời gian thực dựa trên \`order_id\`.
4) Viết ngắn gọn 3 gạch đầu dòng **Checklist triển khai Production** (L7 Load Balancing, Deadline/Keepalive và cách trình duyệt Web kết nối vào luồng này).`,
    rubric: [
      '30% Cú pháp `proto3` chuẩn xác (`package`, kiểu `double` cho lat/lng, `int64` cho timestamp_ms, đánh số Field Tag `1..4` tối ưu 1 byte)',
      '20% Dùng đúng từ khóa `reserved 5; reserved "legacy_zone_code";` bảo vệ tương thích ngược nhị phân',
      '25% Đặt đúng từ khóa `stream` cho Client Streaming và Server Streaming RPC',
      '25% Checklist Production chính xác: L7 Envoy/Istio LB (tránh dính 1 Pod), HTTP/2 Keepalive + Deadline và cầu nối Web (SSE/WebSocket hoặc gRPC-Web tại Gateway)',
    ],
    sampleSolution: `\`\`\`protobuf
syntax = "proto3";
package delivery.tracking.v1;

message LocationPoint {
  reserved 5;
  reserved "legacy_zone_code";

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
  // Client Streaming: đẩy liên tiếp tọa độ chuyến đi → nhận 1 bản tổng kết
  rpc StreamDriverLocations (stream LocationPoint) returns (TripSummary);

  // Server Streaming: gửi 1 order_id → nhận liên tục luồng tọa độ mới nhất
  rpc WatchOrderLocation (TrackOrderRequest) returns (stream LocationPoint);
}
\`\`\`

**Checklist triển khai Production:**
- **Cân bằng tải tầng L7:** Khi chạy nhiều replica trên Kubernetes, bắt buộc đặt **Envoy Proxy / Istio (L7 LB)** hoặc Client-side LB để chia tải đều theo từng HTTP/2 Stream thay vì bị L4 TCP Service dính chặt vào 1 Pod.
- **Deadline & Keepalive:** Đặt gRPC Deadline cho mọi Unary RPC và cấu hình HTTP/2 Keepalive Ping + xử lý reconnect/backoff cho các kênh Streaming dài hạn để phát hiện kết nối "chết ngầm" (half-open TCP).
- **Biên ngoài cho Trình duyệt Web:** Trình duyệt không gọi trực tiếp gRPC thuần được; tại API Gateway, chuyển tiếp luồng Server Streaming từ \`WatchOrderLocation\` ra trình duyệt dưới dạng **SSE / WebSocket** (hoặc đi qua Envoy \`gRPC-Web\`).`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu công ty chỉ có 1 đội nhỏ 4 người đang xây dựng ứng dụng quản lý phòng khám Monolith CRUD đơn giản cho trình duyệt Web, bạn có đề xuất dùng gRPC cho toàn bộ API không?',
      expectedPoints: 'KHÔNG! Với đội nhỏ và kiến trúc Monolith CRUD hướng trực tiếp ra trình duyệt Web, REST + JSON + OpenAPI nhanh triển khai hơn, chạy nguyên bản với `fetch()`, dễ debug ngay trên DevTools Network và không phải gánh thêm hạ tầng `gRPC-Web` hay Envoy L7 Proxy. Chỉ nên đầu tư gRPC khi hệ thống có nhiều microservice đa ngôn ngữ giao tiếp nội bộ dày đặc, yêu cầu độ trễ siêu thấp hoặc cần Streaming mạnh.',
    },
    {
      role: 'Security Lead',
      question: 'Trong mạng nội bộ Microservices dùng gRPC, có nên chạy plaintext (không mã hóa) để tiết kiệm CPU không? Và làm sao xác thực danh tính giữa `OrderService` với `PaymentService`?',
      expectedPoints: 'KHÔNG nên chạy plaintext theo triết lý **Zero Trust**! Trong mạng nội bộ, bắt buộc bật **mTLS (Mutual TLS)** giữa các gRPC service (có thể quản lý tự động chứng chỉ xoay vòng qua Istio/SPIFFE): cả Client lẫn Server đều xuất trình chứng chỉ X.509 để vừa mã hóa toàn bộ lưu lượng HTTP/2, vừa xác thực chắc chắn đúng là `OrderService` được phép gọi hàm `Charge` của `PaymentService`. Đồng thời tắt **gRPC Server Reflection** ở Production.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Giải thích cơ chế **Deadline Propagation** của gRPC giúp cứu hệ thống khỏi Cascading Failure như thế nào, và tại sao phải cẩn thận khi cấu hình Retry tự động cho các lời gọi gRPC?',
      expectedPoints: 'Khi Gateway đặt deadline 300 ms, gRPC truyền thời gian còn lại qua header `grpc-timeout` dọc chuỗi A → B → C; hết 300 ms, toàn bộ nhánh phía sau tự hủy (`CANCELLED`) giải phóng tài nguyên ngay lập tức. Về Retry: chỉ bật Retry có giới hạn (kèm Exponential Backoff + Jitter + Retry Budget) cho các mã lỗi tạm thời như `UNAVAILABLE` và CHỈ trên thao tác **Idempotent** (hoặc có `Idempotency-Key`), tránh gây bão Retry Storm làm sập service đang yếu.',
    },
  ],
};

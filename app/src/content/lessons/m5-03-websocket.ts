import type { Lesson } from '../../types';

export const m5_03_websocket: Lesson = {
  slug: 'm5-03-websocket',
  module: 5,
  order: 3,
  code: '5.3',
  title: 'WebSocket — kênh 2 chiều toàn phần',
  subtitle: 'Hiểu cơ chế nâng cấp HTTP `101 Switching Protocols`, khung truyền siêu nhẹ Full-Duplex, Ping/Pong heartbeat và kiến trúc scale nhiều Server bằng Redis Pub/Sub.',
  minutes: 18,
  level: 'intermediate',
  simulator: 'websocket-heartbeat',
  outcomes: [
    'Mô tả chính xác bắt tay nâng cấp từ HTTP sang WebSocket (`Upgrade: websocket` → `101 Switching Protocols`)',
    'Hiểu cấu trúc khung WebSocket (Frame) giúp giảm overhead xuống chỉ 2–14 byte và hỗ trợ cả Text lẫn Binary',
    'Triển khai cơ chế Ping/Pong Heartbeat để phát hiện kết nối "chết âm thầm" (Half-open TCP)',
    'Thiết kế kiến trúc mở rộng ngang nhiều WebSocket Server bằng Load Balancer (Sticky Session) + Redis Pub/Sub',
  ],
  nodes: [
    { id: 'userA', kind: 'phone', label: 'Zalo Anh An', sublabel: 'wss://chat.app', x: 130, y: 130 },
    { id: 'userB', kind: 'browser', label: 'Zalo Chị Bình', sublabel: 'wss://chat.app', x: 130, y: 340 },
    { id: 'lb', kind: 'lb', label: 'Load Balancer', sublabel: 'Nginx / L4-L7', x: 370, y: 235 },
    { id: 'ws1', kind: 'server', label: 'WS Server #1', sublabel: 'Giữ socket của An', x: 630, y: 130 },
    { id: 'ws2', kind: 'server', label: 'WS Server #2', sublabel: 'Giữ socket của Bình', x: 630, y: 340 },
    { id: 'redis', kind: 'cache', label: 'Redis Pub/Sub', sublabel: 'Cầu nối giữa các WS Server', x: 860, y: 235 },
  ],
  edges: [
    { from: 'userA', to: 'lb', label: 'WSS #1' },
    { from: 'userB', to: 'lb', label: 'WSS #2' },
    { from: 'lb', to: 'ws1', label: 'Sticky' },
    { from: 'lb', to: 'ws2', label: 'Sticky' },
    { from: 'ws1', to: 'redis', label: 'PUBLISH' },
    { from: 'redis', to: 'ws2', label: 'SUBSCRIBE' },
  ],
  steps: [
    {
      title: 'Bước 1: Bắt tay nâng cấp từ HTTP sang WebSocket (`101 Switching Protocols`)',
      shortTitle: 'HTTP Upgrade',
      phase: 'setup',
      body: 'WebSocket bắt đầu bằng một HTTP `GET` bình thường kèm `Upgrade: websocket` và `Sec-WebSocket-Key`. Server đồng ý sẽ trả về **`101 Switching Protocols`**. Kể từ đây, kết nối TCP đó "lột xác" khỏi HTTP hoàn toàn!',
      visibleNodes: ['userA', 'lb', 'ws1'],
      highlight: ['userA', 'ws1'],
      packets: [
        { from: 'userA', to: 'lb', type: 'request', label: 'GET /ws (Upgrade: websocket)' },
        { from: 'lb', to: 'ws1', type: 'request', label: 'Upgrade: websocket' },
        { from: 'ws1', to: 'userA', type: 'response', label: '101 Switching Protocols' },
      ],
      metrics: { 'Cổng mạng': '80 (ws) / 443 (wss)', 'Mã nâng cấp': '101 Switching Protocols' },
    },
    {
      title: 'Bước 2: Truyền 2 chiều đồng thời (Full-Duplex) với khung Frame siêu nhẹ',
      shortTitle: 'Full-Duplex',
      phase: 'solution',
      body: 'Khác SSE chỉ có 1 chiều, trên WebSocket cả Client và Server đều có thể **bắn khung tin (Frame) song song cùng một lúc** mà không cần chờ đợi nhau. Header mỗi khung chỉ nặng **2 đến 14 byte** (so với ~800 byte của HTTP Header)!',
      visibleNodes: ['userA', 'lb', 'ws1'],
      highlight: ['userA', 'ws1'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'event', label: 'Frame: "Đang gõ..." (6 byte header)' },
        { from: 'ws1', to: 'userA', type: 'event', label: 'Frame: "Bình đã xem" (song song!)' },
      ],
      metrics: { 'Header overhead': '2 – 14 byte / frame', 'Kiểu dữ liệu': 'UTF-8 Text & Binary' },
    },
    {
      title: 'Bước 3: Ping / Pong Heartbeat — phát hiện kết nối "chết giả"',
      shortTitle: 'Ping / Pong',
      phase: 'solution',
      body: 'Nếu điện thoại anh An đột ngột tháo pin hoặc rút cáp Wi-Fi, gói TCP FIN không kịp gửi đi → Server vẫn tưởng An đang online! Do đó Server định kỳ gửi khung **Ping** (mỗi 25–30s); nếu không nhận lại **Pong**, Server chủ động đóng socket và chuyển trạng thái thành Offline.',
      visibleNodes: ['userA', 'lb', 'ws1'],
      highlight: ['ws1'],
      packets: [
        { from: 'ws1', to: 'userA', type: 'syn', label: 'Ping (còn sống không?)' },
        { from: 'userA', to: 'ws1', type: 'response', label: 'Pong (vẫn đang online!)' },
      ],
      metrics: { 'Chu kỳ Ping': '25 – 30 giây', 'Tác dụng': 'Giữ NAT mở & dọn zombie socket' },
    },
    {
      title: 'Vấn đề khi mở rộng (Scale): An ở Server #1, Bình ở Server #2!',
      shortTitle: 'Bài toán Scale',
      phase: 'problem',
      body: '1 máy chủ chỉ giữ tốt khoảng 50.000–100.000 kết nối WebSocket. Khi tăng lên 2 Server, kết nối TCP của An nằm trên `WS Server #1`, còn của Bình nằm trên `WS Server #2`. Khi An nhắn *"Chào Bình"*, `WS #1` tìm trong RAM **không thấy socket của Bình đâu cả**!',
      callouts: [
        {
          kind: 'key',
          title: 'WebSocket là Stateful (Có trạng thái)',
          text: 'Mỗi kết nối WebSocket bị "gắn chặt" vào RAM của đúng 1 tiến trình Server cụ thể — không thể chuyển bừa request như REST API stateless.',
        },
      ],
      visibleNodes: ['userA', 'userB', 'lb', 'ws1', 'ws2'],
      highlight: ['ws1', 'ws2'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'event', label: 'Gửi tới Bình: "Chào Bình!"' },
        { from: 'ws1', to: 'ws2', type: 'lost', label: 'WS #1 không giữ socket của Bình!' },
      ],
      metrics: { 'Trạng thái': 'Tin nhắn bị cô lập trên WS #1' },
    },
    {
      title: 'Giải pháp: Ghép Redis Pub/Sub làm "tổng đài" kết nối mọi WS Server',
      shortTitle: 'Redis Pub/Sub',
      phase: 'solution',
      body: 'Mỗi WS Server đăng ký (SUBSCRIBE) kênh của các user đang kết nối với nó trên **Redis Pub/Sub**. Khi An gửi tin cho Bình, `WS #1` bắn `PUBLISH room:an_binh` lên Redis → Redis chuyển tức thì sang `WS #2` → `WS #2` đẩy xuống máy Bình trong vài mili-giây!',
      visibleNodes: ['userA', 'userB', 'lb', 'ws1', 'ws2', 'redis'],
      highlight: ['redis', 'ws2', 'userB'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'event', label: 'Frame: "Chào Bình!"' },
        { from: 'ws1', to: 'redis', type: 'event', label: 'PUBLISH user:binh' },
        { from: 'redis', to: 'ws2', type: 'event', label: 'Đẩy sang WS #2' },
        { from: 'ws2', to: 'userB', type: 'response', label: 'Bình nhận ngay: "Chào Bình!"' },
      ],
      metrics: { 'Mở rộng ngang': 'Hàng triệu kết nối', 'Độ trễ chuyển tiếp': '< 2 ms (Redis RAM)' },
    },
    {
      title: 'Tóm tắt: Sức mạnh và cái giá vận hành của WebSocket',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'WebSocket là tiêu chuẩn vàng cho **giao tiếp 2 chiều tần suất cao** (Chat, Game online, chỉnh sửa tài liệu chung như Google Docs/Figma). Nhưng đi kèm với nó là trách nhiệm tự xây: Heartbeat, Reconnect, Sticky Session (nếu dùng Socket.IO fallback) và Message Broker (Redis/NATS/Kafka) khi scale.',
      visibleNodes: ['userA', 'userB', 'lb', 'ws1', 'ws2', 'redis'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'event', label: 'WSS Full-Duplex' },
        { from: 'ws2', to: 'userB', type: 'event', label: 'Scale qua Redis Pub/Sub' },
      ],
      metrics: { 'Phù hợp': 'Chat, Game, Co-editing', 'Bảo mật': 'Luôn dùng wss:// (TLS)' },
    },
  ],
  theory: {
    intro:
      'WebSocket (RFC 6455) ra đời để chấm dứt mọi thủ thuật chắp vá trên HTTP: chỉ sau duy nhất 1 bắt tay HTTP Upgrade, Client và Server sở hữu ngay một đường ống TCP hai chiều toàn phần (Full-Duplex) có độ trễ cực thấp.',
    beginnerAnalogy: {
      headline: 'WebSocket giống "Cuộc gọi điện thoại 2 chiều thông suốt", còn scale nhiều Server giống "Tổng đài nội bộ có loa liên phòng"!',
      story:
        '- **HTTP bình thường:** Giống gửi thư bưu điện — mỗi câu hỏi phải ghi lại đầy đủ họ tên, địa chỉ người gửi/nhận (Header) rồi mới gửi được.\n- **WebSocket:** Bạn nhấc máy gọi một lần duy nhất (`101 Switching Protocols`). Khi đầu dây bên kia bấm nghe, đường dây mở thông suốt 2 chiều: bạn và bạn mình có thể nói chuyện, ngắt lời, cười đùa **cùng một lúc** mà không cần đọc lại địa chỉ nhà trước mỗi câu nói!\n- **Redis Pub/Sub khi có nhiều Server:** Công ty có 2 nhân viên trực tổng đài (WS #1 và WS #2). Anh An đang giữ máy ở bàn cô trực #1, chị Bình đang giữ máy ở bàn cô trực #2. Hai cô chỉ cần nhắn qua hệ thống loa nội bộ chung (Redis Pub/Sub) là chuyển lời giữa An và Bình ngay trong tích tắc.',
      mapping: [
        { realLife: 'Bấm gọi & đầu kia nhấc máy giữ đường dây', techConcept: 'HTTP `Upgrade: websocket` → `101`', meaning: 'Bắt tay ban đầu qua cổng 80/443 rồi chuyển hẳn sang giao thức WebSocket.' },
        { realLife: 'Nói chuyện 2 chiều cùng lúc không cần đọc lại địa chỉ', techConcept: 'Full-Duplex Framing (2–14 byte)', meaning: 'Hai bên đẩy dữ liệu bất cứ lúc nào với chi phí header gần như bằng 0.' },
        { realLife: 'Lâu lâu hỏi "Alo còn nghe không?"', techConcept: 'Ping / Pong Control Frames', meaning: 'Phát hiện kết nối đã rớt ngầm và giữ cho router NAT không cắt kết nối rảnh.' },
        { realLife: 'Loa liên phòng giữa các bàn tổng đài', techConcept: 'Redis Pub/Sub / NATS / Kafka', meaning: 'Định tuyến tin nhắn giữa hàng chục WebSocket Server chạy song song.' },
      ],
    },
    sections: [
      {
        heading: 'Giải phẫu bắt tay `101 Switching Protocols` & cấu trúc Frame (RFC 6455)',
        paragraphs: [
          'Để đảm bảo Server thực sự hiểu WebSocket (tránh proxy cũ cache nhầm), Client gửi một chuỗi ngẫu nhiên `Sec-WebSocket-Key`. Server nối chuỗi này với hằng số GUID chuẩn RFC (`258EAFA5-E914-47DA-95CA-C5AB0DC85B11`), băm SHA-1 rồi mã hóa Base64 trả về trong `Sec-WebSocket-Accept`:',
        ],
        code: {
          language: 'http',
          caption: 'Bắt tay nâng cấp HTTP/1.1 → WebSocket (RFC 6455)',
          content: `# Client → Server
GET /chat HTTP/1.1
Host: chat.zalo.me
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Origin: https://chat.zalo.me

# Server → Client
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=`,
        },
        bullets: [
          '**Client-to-Server Masking:** Mọi khung tin gửi từ trình duyệt lên Server bắt buộc phải được trộn (XOR mask) bằng 4 byte ngẫu nhiên để ngăn tấn công đầu độc cache (Cache Poisoning) trên các proxy cổ đại.',
          '**Hỗ trợ Binary gốc:** Ngoài văn bản JSON, WebSocket gửi trực tiếp mảng nhị phân (`ArrayBuffer` / Protobuf / MessagePack), giúp các app như Figma, Discord hay game giảm 50–70% băng thông.',
        ],
      },
      {
        heading: 'Kiến trúc mở rộng WebSocket đạt 1.000.000 kết nối đồng thời',
        paragraphs: ['Mở rộng hệ thống Stateful như WebSocket khó hơn REST API gấp nhiều lần vì 4 nút thắt kỹ thuật sau:'],
        table: {
          headers: ['Nút thắt khi Scale', 'Nguyên nhân', 'Cách giải quyết chuẩn Production'],
          rows: [
            ['File Descriptor Limit', 'Linux mặc định giới hạn 1.024 socket/tiến trình', 'Tăng `ulimit -n` và `fs.file-max` lên 1.000.000+'],
            ['Bão phân phối chéo Server', 'User A và User B nối vào 2 node khác nhau', 'Dùng **Redis Pub/Sub**, NATS hoặc Kafka làm Message Bus'],
            ['Sticky Session (Socket.IO)', 'Socket.IO bắt đầu bằng HTTP Long-polling rồi mới Upgrade', 'Bật Sticky Session (IP Hash / Cookie) trên Load Balancer khi bắt tay'],
            ['Graceful Deploy (Deploy không rớt)', 'Restart 1 server làm đứt 50.000 kết nối cùng lúc', 'Drain kết nối từ từ theo từng đợt (staggered disconnect) kèm jitter'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'CSWSH — Cross-Site WebSocket Hijacking (Tấn công mượn danh WebSocket)',
        scenario: 'Server xác thực WebSocket chỉ dựa vào Cookie phiên đăng nhập nhưng **quên kiểm tra header `Origin`** khi nâng cấp kết nối.',
        impact: 'Trình duyệt KHÔNG áp dụng cơ chế CORS Preflight chặn WebSocket! Một trang web độc hại có thể mở thẳng `new WebSocket("wss://bank.vn/ws")`, trình duyệt tự đính kèm Cookie của nạn nhân → kẻ tấn công đọc toàn bộ tin nhắn và gửi lệnh thay nạn nhân!',
        mitigation: 'Bắt buộc kiểm tra nghiêm ngặt header **`Origin`** phía Server trong bước Handshake, hoặc dùng một Ticket xác thực dùng 1 lần (one-time auth token) cấp qua REST API có bảo vệ CSRF.',
      },
      {
        title: 'Backpressure & Tràn bộ nhớ vì Client mạng yếu (Slow Consumer)',
        scenario: 'Trong phòng livestream 50.000 người, Server bắn 100 bình luận/giây xuống tất cả socket. Có 2.000 người dùng mạng 3G cực chậm không kịp đọc dữ liệu.',
        impact: 'Dữ liệu tồn đọng dồn đầy vào bộ đệm gửi (send buffer) trong RAM Server → sau vài phút Server bị Linux giết vì tràn RAM (OOM Killed), làm sập cả 48.000 người còn lại!',
        mitigation: 'Kiểm tra `ws.bufferedAmount`: nếu bộ đệm của 1 client vượt ngưỡng (ví dụ 256 KB), chủ động **bỏ bớt tin nhắn không quan trọng (drop)** hoặc ngắt kết nối client chậm đó để bảo vệ cả cụm.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phát hiện người dùng đã tắt app / mất mạng',
        junior: 'Chỉ lắng nghe sự kiện `ws.on("close")` → khi khách rớt 4G đột ngột, danh sách online vẫn báo "Đang hoạt động" suốt hàng tiếng đồng hồ.',
        senior: 'Chạy vòng lặp **Ping/Pong heartbeat** (ví dụ mỗi 25s, timeout 10s) để phát hiện half-open TCP connection và tự động dọn socket chết.',
      },
      {
        topic: 'Tin nhắn gửi đi khi dùng Redis Pub/Sub thuần',
        junior: 'Nghĩ rằng cứ đẩy vào Redis Pub/Sub là không bao giờ mất tin nhắn.',
        senior: 'Hiểu rõ Redis Pub/Sub là **Fire-and-Forget** (nếu không ai đang lắng nghe lúc đó thì tin biến mất!). Vì vậy luôn **lưu tin nhắn vào Database / Redis Streams trước**, rồi mới `PUBLISH` để đẩy tức thì; khi client nối lại sẽ đồng bộ bù từ DB.',
      },
    ],
    myths: [
      {
        myth: 'WebSocket nhanh hơn HTTP vì nó chạy trên UDP thay vì TCP.',
        truth:
          'Sai! WebSocket chạy hoàn toàn trên **TCP** (giống HTTP) nên đảm bảo thứ tự gói tin và không mất gói. Nó nhanh hơn HTTP chủ yếu nhờ **bỏ qua chi phí bắt tay lại và giảm kích thước header xuống vài byte** trên một kết nối duy trì lâu dài.',
      },
      {
        myth: 'Dùng Socket.IO tức là đang dùng WebSocket thuần chuẩn trình duyệt.',
        truth:
          'Socket.IO là một **thư viện ứng dụng có giao thức riêng** bọc bên trên WebSocket (kèm fallback Long-polling, room, auto-reconnect). Client WebSocket thuần (`new WebSocket()`) KHÔNG thể kết nối trực tiếp tới Socket.IO Server và ngược lại!',
      },
    ],
    references: [
      { label: 'RFC 6455 — The WebSocket Protocol', url: 'https://datatracker.ietf.org/doc/html/rfc6455' },
      { label: 'OWASP — Cross-Site WebSocket Hijacking (CSWSH)', url: 'https://owasp.org/www-community/vulnerabilities/Cross-Site_WebSocket_Hijacking' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo / Discord / Slack',
      tag: 'Messaging & Presence',
      title: 'Cách giữ hàng triệu kết nối chat đồng thời với độ trễ dưới 50 ms',
      story:
        'Các nền tảng chat như Zalo, Slack hay Discord duy trì một cụm **Edge WebSocket Gateway** chuyên biệt (thường viết bằng Go, Rust, Elixir hoặc C++) chỉ làm nhiệm vụ giữ hàng triệu kết nối TCP, giải nén frame và quản lý Ping/Pong. Các dịch vụ nghiệp vụ phía sau (Lưu DB, Anti-spam, Push Notification) tách riêng và giao tiếp qua Message Bus (Kafka/NATS/Redis). Nhờ tách tầng Gateway, khi team nghiệp vụ deploy code mới, hàng triệu người dùng không hề bị rớt kết nối!',
      takeaway: 'Ở quy mô lớn, luôn tách **WebSocket Gateway (Stateful)** khỏi **Business Logic Services (Stateless)**.',
    },
    {
      app: 'Figma / Google Docs',
      tag: 'Co-editing Binary',
      title: 'Di chuyển con trỏ chuột 60 khung hình/giây qua Binary WebSocket',
      story:
        'Khi 20 nhà thiết kế cùng kéo khung hình trên Figma, hàng trăm cập nhật tọa độ `(x, y)` bay 2 chiều mỗi giây. Figma sử dụng WebSocket kết hợp định dạng nhị phân gọn nhẹ (CRDT updates) giúp kích thước mỗi gói chỉ vài chục byte, mang lại cảm giác mượt mà như phần mềm cài trên máy.',
      takeaway: 'Khả năng truyền **Binary Full-Duplex** là ưu thế tuyệt đối của WebSocket mà SSE và Polling không thể thay thế.',
    },
  ],
  lab: {
    folderPath: 'labs/m5-03-websocket-handshake',
    summary: 'Thử nghiệm giữ sống kết nối (Heartbeat Ping/Pong) và cơ chế tự nối lại (Exponential Backoff + Jitter) trên **WebSocket Heartbeat Simulator**, sau đó dùng DevTools bắt gói tin `101 Switching Protocols`.',
    tools: ['WebSocket Heartbeat Simulator', 'Chrome DevTools (Network → WS)', 'websocat / wscat'],
    steps: [
      {
        title: 'Thử ngắt mạng và xem Reconnect trên WebSocket Heartbeat Simulator',
        instruction: 'Bấm **Ngắt mạng** ở mô phỏng phía trên, quan sát Heartbeat phát hiện đứt kết nối và thử nối lại với Exponential Backoff + Jitter (bật/tắt Jitter để so sánh).',
      },
      {
        title: 'Kết nối thử tới một WebSocket Echo Server bằng `wscat` (hoặc DevTools)',
        instruction: 'Dùng lệnh sau trong Terminal để bắt tay `wss://` và gõ tin nhắn 2 chiều trực tiếp.',
        command: 'npx wscat -c wss://echo.websocket.events',
        expectedOutput: 'Connected (press CTRL+C to quit)\\n> Xin chao WebSocket\\n< Xin chao WebSocket',
        tip: 'Mở Chrome DevTools → tab Network → lọc mục **WS** trên các web như chat.zalo.me hoặc figma.com, chọn kết nối `101` rồi bấm sang tab con **Messages** để xem từng khung dữ liệu bay lên (xanh) và bay xuống (đỏ)!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng Redis Pub/Sub nối các WebSocket Server, ta vẫn phải lưu tin nhắn xuống Database trước khi gửi đi?',
      'Vì sao kiểm tra header `Origin` lại cực kỳ quan trọng đối với bảo mật WebSocket?',
    ],
  },
  quiz: [
    {
      id: 'm5-03-q1',
      kind: 'single',
      prompt: 'Mã trạng thái HTTP nào cho biết Server đã đồng ý nâng cấp kết nối từ HTTP sang WebSocket?',
      options: ['200 OK', '101 Switching Protocols', '206 Partial Content', '301 Moved Permanently'],
      correctIndex: 1,
      explanation: 'Theo RFC 6455, Server xác nhận chuyển đổi giao thức bằng mã `101 Switching Protocols` kèm header `Upgrade: websocket`.',
    },
    {
      id: 'm5-03-q2',
      kind: 'single',
      prompt: 'Mục đích chính của cơ chế Ping / Pong Heartbeat trong WebSocket là gì?',
      options: [
        'Mã hóa nội dung tin nhắn thay cho TLS',
        'Phát hiện kết nối đã chết âm thầm (half-open) do rớt mạng đột ngột và giữ cho Router/NAT không đóng kết nối rảnh',
        'Tăng tốc độ truyền file ảnh',
        'Xác thực mật khẩu người dùng định kỳ',
      ],
      correctIndex: 1,
      explanation: 'Khi mạng rớt đột ngột không có gói TCP FIN, Ping/Pong giúp Server biết client đã offline để giải phóng RAM và giữ kết nối sống qua NAT/Firewall.',
    },
    {
      id: 'm5-03-q3',
      kind: 'incident',
      context: 'Ứng dụng chat chạy 1 Server WebSocket rất tốt. Khi công ty thêm Server WebSocket thứ 2 phía sau Nginx Load Balancer để chịu tải, anh An (nối vào Server 1) nhắn tin cho chị Bình (nối vào Server 2) nhưng chị Bình không bao giờ nhận được tin real-time (phải F5 mới thấy).',
      prompt: 'Giải pháp kiến trúc chuẩn nhất để sửa lỗi này là gì?',
      options: [
        'Tắt Server thứ 2 đi và chỉ chạy mãi 1 Server duy nhất',
        'Thêm một Message Broker như Redis Pub/Sub (hoặc NATS/Kafka) làm cầu nối để các WebSocket Server chuyển tiếp sự kiện cho nhau',
        'Đổi giao thức từ `wss://` sang `ws://`',
        'Tăng thời gian Ping lên 5 phút',
      ],
      correctIndex: 1,
      explanation: 'Mỗi WS Server chỉ nắm các socket kết nối trực tiếp vào mình; cần một Message Broker chung (Redis Pub/Sub) để định tuyến tin nhắn xuyên các node.',
    },
    {
      id: 'm5-03-q4',
      kind: 'single',
      prompt: 'Vì sao ứng dụng WebSocket dùng Cookie để xác thực có thể dính lỗ hổng CSWSH (Cross-Site WebSocket Hijacking) nếu lập trình viên chủ quan?',
      options: [
        'Vì WebSocket không chạy qua HTTPS được',
        'Vì trình duyệt không chạy CORS Preflight chặn WebSocket mà vẫn tự gửi Cookie sang domain khác → Server bắt buộc phải tự kiểm tra header `Origin`',
        'Vì Cookie không gửi được trong bước Handshake',
        'Vì WebSocket tự động tắt cờ `HttpOnly`',
      ],
      correctIndex: 1,
      explanation: 'Same-Origin Policy không chặn trang web lạ khởi tạo kết nối WebSocket kèm Cookie của nạn nhân, do đó Server phải xác minh nghiêm ngặt header `Origin` hoặc dùng one-time token.',
    },
    {
      id: 'm5-03-q5',
      kind: 'single',
      prompt: 'Nếu một vài Client mạng quá yếu không kịp đọc tin nhắn livestream 100 tin/giây trên WebSocket, rủi ro lớn nhất đối với Server là gì?',
      options: [
        'Server tự chuyển sang HTTP/1.0',
        'Bộ đệm gửi (send buffer) của các socket chậm phình to làm tràn RAM (OOM) kéo sập toàn bộ Server',
        'Các Client khác bị đổi mật khẩu',
        'Database tự động xóa bảng',
      ],
      correctIndex: 1,
      explanation: 'Cần theo dõi backpressure (`bufferedAmount`) và chủ động bỏ tin cũ hoặc ngắt socket chậm để bảo vệ bộ nhớ chung của cụm Server.',
    },
  ],
  interview: [
    {
      question: 'Tại sao khi dùng Nginx làm Reverse Proxy cho WebSocket, cấu hình mặc định lại làm WebSocket báo lỗi kết nối thất bại?',
      answer:
        'Vì `Upgrade` và `Connection` là các **Hop-by-Hop Header** nên mặc định Nginx (vốn chuyển tiếp bằng HTTP/1.0) sẽ KHÔNG gửi chúng tới Backend. Ta bắt buộc phải cấu hình thêm 3 dòng: `proxy_http_version 1.1;`, `proxy_set_header Upgrade $http_upgrade;`, `proxy_set_header Connection "upgrade";` (và tăng `proxy_read_timeout` hoặc dùng Ping/Pong định kỳ nhỏ hơn timeout của Nginx).',
    },
  ],
  deliverable: {
    title: 'Viết cấu hình Nginx Reverse Proxy & sơ đồ kiến trúc scale WebSocket Chat cho 200.000 người dùng',
    brief: `Hệ thống chat của bạn dự kiến đạt 200.000 kết nối WebSocket đồng thời (trung bình 4 node WS). Hãy trình bày:
1) Đoạn cấu hình Nginx Reverse Proxy chuẩn để hỗ trợ \`wss://\` không bị cắt sau 60s
2) Luồng đi của 1 tin nhắn từ User A (Node 1) tới User B (Node 3) đảm bảo không mất tin ngay cả khi B đang offline
3) Chiến lược chống bão kết nối lại khi deploy bản cập nhật mới.`,
    rubric: [
      '35% Cấu hình Nginx chính xác 3 chỉ thị Upgrade (`proxy_http_version 1.1`, `Upgrade`, `Connection`) và giải thích tương tác giữa `proxy_read_timeout` với Ping/Pong',
      '35% Mô tả đúng thứ tự: Lưu DB (lấy `msg_id`) → PUBLISH Redis Pub/Sub → WS Node nhận & đẩy (nếu B offline thì chuyển Push Notification)',
      '30% Có kế hoạch Graceful Shutdown + Random Jitter khi Client reconnect để tránh đánh sập DB/Auth',
    ],
    sampleSolution: `- **1) Nginx config:**\n  \`proxy_http_version 1.1;\`\n  \`proxy_set_header Upgrade $http_upgrade;\`\n  \`proxy_set_header Connection "upgrade";\`\n  \`proxy_read_timeout 75s;\` (kết hợp Ping/Pong mỗi 25s để kết nối sống vô hạn nhưng vẫn phát hiện socket chết trong < 75s).\n- **2) Luồng tin nhắn bền vững:** Client A gửi tin kèm \`client_msg_id\` → Node 1 lưu xuống DB/Cassandra thành công → trả ACK cho A → \`PUBLISH user:B\` qua Redis Pub/Sub → Node 3 đang giữ socket của B đẩy xuống ngay; nếu Redis báo không có subscriber nào (B offline) → đẩy sang hàng đợi FCM/APNs Push Notification.\n- **3) Zero-downtime Deploy:** Đưa Node mới lên nhận traffic mới, đồng thời trên Node cũ không cắt đột ngột 50.000 socket mà gửi tín hiệu đóng xoay vòng (ví dụ 2.000 kết nối/giây) kèm Client backoff có Jitter.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nhiều bạn dùng Redis Pub/Sub để broadcast cho toàn bộ 20 WS Server khi có tin nhắn mới. Nếu mở rộng lên 100 WS Server, cách "mọi node đều nhận mọi tin" sẽ vỡ ở đâu và cải tiến thế nào?',
      expectedPoints: 'Nếu broadcast mù cho cả 100 node, băng thông mạng và CPU lọc tin thừa tăng theo cấp số nhân `O(N)`. Giải pháp: **Sharded Pub/Sub (Redis 7+)** hoặc chỉ `SUBSCRIBE` đúng kênh của các `userId`/`roomId` hiện đang có kết nối thực sự trên node đó (hoặc dùng bảng định tuyến `userId → gateway_node_id` để gửi trực tiếp qua gRPC tới đúng 1 node).',
    },
    {
      role: 'Security Lead',
      question: 'Nếu người dùng bị thu hồi quyền (bị khóa tài khoản hoặc đổi mật khẩu) nhưng kết nối WebSocket của họ đã bắt tay từ 2 tiếng trước và vẫn đang mở, điều gì xảy ra?',
      expectedPoints: 'Vì xác thực chỉ diễn ra lúc bắt tay `101`, kết nối WebSocket cũ vẫn tiếp tục gửi/nhận dữ liệu trái phép! Phải phát một sự kiện nội bộ `session:revoked:<userId>` qua Redis Pub/Sub để WS Gateway lập tức tìm và gọi `socket.close(4001, "Unauthorized")` cắt đứt phiên ngay tức thì.',
    },
  ],
};

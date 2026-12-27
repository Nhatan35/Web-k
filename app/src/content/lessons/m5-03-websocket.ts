import type { Lesson } from '../../types';

export const m5_03_websocket: Lesson = {
  slug: 'm5-03-websocket',
  module: 5,
  order: 3,
  code: '5.3',
  title: 'WebSocket — kênh 2 chiều toàn phần',
  subtitle: 'Hiểu cơ chế nâng cấp HTTP `101 Switching Protocols`, khung truyền siêu nhẹ Full-Duplex, Ping/Pong heartbeat và kiến trúc scale nhiều Server bằng Redis Pub/Sub.',
  minutes: 22,
  level: 'intermediate',
  simulator: 'websocket-heartbeat',
  practicalGoal: {
    goal: 'Nắm vững bắt tay nâng cấp HTTP `101 Switching Protocols`, thiết kế kết nối WebSocket 2 chiều bền bỉ có Ping/Pong Heartbeat + Jitter Reconnect, bảo vệ chống CSWSH và mở rộng ngang hàng trăm nghìn kết nối bằng Redis Pub/Sub.',
    applications: [
      {
        situation: 'Xây dựng ứng dụng Chat real-time (Zalo/Slack), đấu giá trực tiếp hoặc cộng tác nhiều người (Figma)',
        howYouUseIt: 'Tận dụng kênh Full-Duplex có header chỉ 2–14 byte hỗ trợ cả JSON lẫn nhị phân (Protobuf/ArrayBuffer) với độ trễ dưới 50 ms.',
      },
      {
        situation: 'Cấu hình Nginx Reverse Proxy hỗ trợ `wss://` chuẩn production',
        howYouUseIt: 'Tránh triệt để lỗi `400`/`502` lúc bắt tay bằng 3 chỉ thị Hop-by-Hop (`proxy_http_version 1.1`, `Upgrade`, `Connection`) và cân chỉnh `proxy_read_timeout` khớp chu kỳ Ping/Pong.',
      },
      {
        situation: 'Mở rộng hệ thống từ 1 WebSocket Server lên nhiều Node chịu tải hàng trăm nghìn user',
        howYouUseIt: 'Kết hợp lưu Database trước khi `PUBLISH` qua Redis Pub/Sub, kiểm soát `bufferedAmount` chống tràn RAM vì Slow Consumer và thu hồi phiên ngay khi user bị khóa tài khoản.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'System Architect', 'DevOps / SRE'],
  },
  outcomes: [
    'Mô tả chính xác bắt tay nâng cấp từ HTTP sang WebSocket (`Upgrade: websocket`, `Sec-WebSocket-Key` → `101 Switching Protocols`)',
    'Hiểu cấu trúc khung WebSocket (Frame) với overhead chỉ 2–14 byte, cơ chế Client-to-Server Masking và hỗ trợ cả Text lẫn Binary',
    'Triển khai Ping/Pong Heartbeat để phát hiện Half-open TCP, kết hợp Exponential Backoff + Random Jitter chống Thundering Herd',
    'Thiết kế kiến trúc scale nhiều WebSocket Server bằng Redis Pub/Sub + lưu trữ bền vững, bảo vệ chống CSWSH (`Origin`) và kiểm soát Backpressure',
  ],
  nodes: [
    { id: 'userA', kind: 'phone', label: 'Zalo Anh An', sublabel: 'wss://chat.app', x: 130, y: 130 },
    { id: 'userB', kind: 'browser', label: 'Zalo Chị Bình', sublabel: 'wss://chat.app', x: 130, y: 340 },
    { id: 'lb', kind: 'lb', label: 'Load Balancer', sublabel: 'Nginx / L4-L7', x: 370, y: 235 },
    { id: 'ws1', kind: 'server', label: 'WS Server #1', sublabel: 'Giữ socket của An', x: 630, y: 130 },
    { id: 'ws2', kind: 'server', label: 'WS Server #2', sublabel: 'Giữ socket của Bình', x: 630, y: 340 },
    { id: 'redis', kind: 'cache', label: 'Redis Pub/Sub', sublabel: 'Cầu nối các WS Server', x: 860, y: 235 },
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
      title: 'Khi SSE chưa đủ: Cần bắn dữ liệu 2 chiều tốc độ cao & hỗ trợ Nhị phân!',
      shortTitle: 'Cần 2 chiều',
      phase: 'problem',
      body: 'SSE chỉ chảy 1 chiều (Server → Client) và chỉ gửi được văn bản UTF-8. Nhưng với ứng dụng Chat sôi nổi (gửi tin, báo *"Đang gõ..."*, báo *"Đã xem"* liên tục), game bắn súng hay kéo con trỏ chuột Figma 60 lần/giây, ta cần một đường ống **2 chiều toàn phần** hỗ trợ cả dữ liệu nhị phân siêu gọn.',
      visibleNodes: ['userA', 'lb', 'ws1'],
      highlight: ['userA'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'request', label: 'Cần đẩy lên 60 gói/giây' },
        { from: 'ws1', to: 'userA', type: 'event', label: 'Cần đẩy xuống song song!' },
      ],
      metrics: { 'Yêu cầu': '2 chiều đồng thời', 'Định dạng': 'Text & Binary' },
    },
    {
      title: 'Bước 1: Bắt tay nâng cấp từ HTTP sang WebSocket (`101 Switching Protocols`)',
      shortTitle: 'Bắt tay 101',
      phase: 'setup',
      body: 'WebSocket khéo léo mượn đường cổng 80/443 bằng một HTTP `GET` bình thường kèm header `Upgrade: websocket` và `Sec-WebSocket-Key`. Server đồng ý sẽ đáp **`101 Switching Protocols`** kèm `Sec-WebSocket-Accept`. Ngay sau đó, kết nối TCP đó "lột xác" rời khỏi HTTP vĩnh viễn!',
      callouts: [
        {
          kind: 'key',
          title: 'Đi chung cổng 443 với HTTPS',
          text: 'Nhờ bắt đầu bằng HTTP Upgrade trên cổng 443 (`wss://`), WebSocket đi qua được đa số tường lửa và dùng chung chứng chỉ TLS của website.',
        },
      ],
      visibleNodes: ['userA', 'lb', 'ws1'],
      highlight: ['userA', 'ws1'],
      packets: [
        { from: 'userA', to: 'lb', type: 'request', label: 'GET /ws (Upgrade: websocket)' },
        { from: 'lb', to: 'ws1', type: 'request', label: 'Chuyển tiếp Upgrade' },
        { from: 'ws1', to: 'userA', type: 'response', label: '101 Switching Protocols' },
      ],
      metrics: { 'Cổng mạng': '80 (ws) / 443 (wss)', 'Mã nâng cấp': '101 Switching Protocols' },
    },
    {
      title: 'Bước 2: Truyền 2 chiều đồng thời (Full-Duplex) với khung Frame siêu nhẹ',
      shortTitle: 'Full-Duplex',
      phase: 'solution',
      body: 'Sau mã `101`, cả Client và Server đều có thể **bắn khung tin (Frame) song song cùng lúc** mà không cần chờ đợi nhau. Header mỗi Frame chỉ tốn **2 đến 14 byte** (nhẹ hơn ~60 lần so với ~800 byte HTTP Header) và mang được cả JSON lẫn mảng nhị phân (`ArrayBuffer`/Protobuf).',
      callouts: [
        {
          kind: 'good',
          title: 'Overhead giảm hơn 95%',
          text: 'Bỏ sạch chuỗi HTTP Header/Cookie lặp lại — mỗi tin nhắn nhỏ hay tọa độ chuột chỉ còn vài byte khung điều khiển.',
        },
      ],
      visibleNodes: ['userA', 'lb', 'ws1'],
      highlight: ['userA', 'ws1'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'event', label: 'Frame: "Đang gõ..." (6 byte header)' },
        { from: 'ws1', to: 'userA', type: 'event', label: 'Frame: "Bình đã xem" (song song!)' },
      ],
      metrics: { 'Header overhead': '2 – 14 byte / frame', 'Kiểu dữ liệu': 'UTF-8 Text & Binary' },
    },
    {
      title: 'Cạm bẫy kết nối dài: Điện thoại mất sóng đột ngột tạo "Kết nối chết giả"',
      shortTitle: 'Kết nối chết',
      phase: 'problem',
      body: 'Nếu điện thoại anh An bất ngờ hết pin hoặc rút dây mạng Wi-Fi, máy không kịp gửi gói đóng `TCP FIN`. Kết nối rơi vào trạng thái **Half-open TCP**: `WS Server #1` không hề nhận được sự kiện `close`, vẫn tưởng anh An đang online và giữ khư khư socket trong RAM hàng tiếng đồng hồ!',
      visibleNodes: ['userA', 'lb', 'ws1'],
      highlight: ['userA', 'ws1'],
      packets: [
        { from: 'userA', to: 'lb', type: 'lost', label: 'Mất 4G đột ngột (không TCP FIN!)' },
        { from: 'ws1', to: 'lb', type: 'error', label: 'Server vẫn tưởng An đang Online' },
      ],
      metrics: { 'Trạng thái TCP': 'Half-open (chết ngầm)', 'Hậu quả': 'Sai trạng thái & rò RAM' },
    },
    {
      title: 'Bước 3: Ping / Pong Heartbeat — kiểm tra nhịp tim & giữ NAT mở',
      shortTitle: 'Ping / Pong',
      phase: 'solution',
      body: 'Để phát hiện kết nối chết giả, Server định kỳ gửi khung điều khiển **Ping** (mỗi 25–30s); trình duyệt/app tự động đáp lại **Pong**. Nếu quá 10 giây không thấy Pong, Server chủ động gọi `terminate()` dọn sạch socket và chuyển trạng thái anh An sang Offline!',
      callouts: [
        {
          kind: 'changed',
          title: 'Một mũi tên trúng hai đích',
          text: 'Ping/Pong vừa giúp phát hiện zombie socket trong < 40 giây, vừa giữ cho Router NAT / Nginx (`proxy_read_timeout 60s`) không cắt nhầm kết nối đang rảnh.',
        },
      ],
      visibleNodes: ['userA', 'lb', 'ws1'],
      highlight: ['ws1', 'userA'],
      packets: [
        { from: 'ws1', to: 'userA', type: 'syn', label: 'Control Frame: Ping (0x9)' },
        { from: 'userA', to: 'ws1', type: 'response', label: 'Control Frame: Pong (0xA)' },
      ],
      metrics: { 'Chu kỳ Ping': '25 – 30 giây', 'Timeout dọn': '10 giây không Pong' },
    },
    {
      title: 'Vấn đề khi mở rộng (Scale): An nằm ở Server #1, Bình nằm ở Server #2!',
      shortTitle: 'Bài toán Scale',
      phase: 'problem',
      body: 'Một máy chủ chỉ giữ mượt khoảng 50.000–100.000 socket. Khi thêm node thứ 2, socket TCP của An gắn chặt trong RAM của `WS Server #1`, còn socket của Bình nằm trên `WS Server #2`. Khi An gửi *"Chào Bình!"*, `WS #1` tra trong RAM **không hề thấy Bình đâu cả**!',
      callouts: [
        {
          kind: 'key',
          title: 'WebSocket là Stateful (Có trạng thái)',
          text: 'Mỗi kết nối TCP bị "khóa" vào đúng 1 tiến trình Server cụ thể — không thể phân phối ngẫu nhiên từng gói tin như REST API stateless.',
        },
      ],
      visibleNodes: ['userA', 'userB', 'lb', 'ws1', 'ws2'],
      highlight: ['ws1', 'ws2'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'event', label: 'Gửi tới Bình: "Chào Bình!"' },
        { from: 'ws1', to: 'ws2', type: 'lost', label: 'WS #1 không giữ socket của Bình!' },
      ],
      metrics: { 'Trạng thái': 'Tin nhắn bị cô lập', 'Giới hạn 1 node': '≈ 50k – 100k socket' },
    },
    {
      title: 'Bước 4: Ghép Redis Pub/Sub làm "tổng đài" liên kết mọi WebSocket Server',
      shortTitle: 'Redis Pub/Sub',
      phase: 'solution',
      body: 'Mỗi WS Server đăng ký (`SUBSCRIBE`) kênh của các user đang kết nối trên mình vào **Redis Pub/Sub**. Khi An nhắn tin, `WS #1` bắn `PUBLISH user:binh` lên Redis → Redis chuyển tức thì (< 2 ms) sang `WS #2` → `WS #2` đẩy ngay xuống màn hình chị Bình!',
      visibleNodes: ['userA', 'userB', 'lb', 'ws1', 'ws2', 'redis'],
      highlight: ['redis', 'ws2', 'userB'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'event', label: 'Frame: "Chào Bình!"' },
        { from: 'ws1', to: 'redis', type: 'event', label: 'PUBLISH user:binh' },
        { from: 'redis', to: 'ws2', type: 'event', label: 'Chuyển tiếp sang WS #2' },
        { from: 'ws2', to: 'userB', type: 'response', label: 'Bình nhận ngay (< 20 ms)!' },
      ],
      metrics: { 'Mở rộng ngang': 'Hàng triệu kết nối', 'Độ trễ Redis': '< 2 ms (trong RAM)' },
    },
    {
      title: 'Quy tắc sống còn: Luôn lưu Database TRƯỚC khi bắn Redis Pub/Sub!',
      shortTitle: 'Lưu DB trước!',
      phase: 'solution',
      body: 'Cạm bẫy kinh điển: Redis Pub/Sub thuần là **"bắn xong quên" (Fire-and-Forget)** — nếu đúng lúc đó chị Bình đang tắt máy hoặc đang chuyển Wi-Fi sang 4G thì không có node nào lắng nghe và tin nhắn biến mất vĩnh viễn! Chuẩn production: luôn **ghi tin nhắn xuống Database trước**, trả ACK cho An, rồi mới `PUBLISH` qua Redis (nếu offline thì bắn Push Notification).',
      callouts: [
        {
          kind: 'myth',
          title: 'Redis Pub/Sub KHÔNG lưu lịch sử tin nhắn',
          text: 'Muốn đảm bảo không bao giờ mất tin nhắn, Database (hoặc Redis Streams / Kafka) mới là nguồn chân lý; Pub/Sub chỉ làm nhiệm vụ đánh thức real-time.',
        },
      ],
      visibleNodes: ['userA', 'userB', 'ws1', 'ws2', 'redis'],
      highlight: ['ws1', 'redis'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'event', label: '1. Lưu DB + cấp msg_id' },
        { from: 'ws1', to: 'redis', type: 'event', label: '2. PUBLISH đẩy real-time' },
        { from: 'ws2', to: 'userB', type: 'response', label: '3. Offline → đồng bộ từ DB' },
      ],
      metrics: { 'Bền vững dữ liệu': '100% (lưu DB trước)', 'Offline Fallback': 'FCM / APNs Push' },
    },
    {
      title: 'Tóm tắt: Sức mạnh Full-Duplex và cái giá vận hành của WebSocket',
      shortTitle: 'Tổng kết WS',
      phase: 'recap',
      body: 'WebSocket là tiêu chuẩn vàng cho **giao tiếp 2 chiều tần suất cao & nhị phân** (Chat, Game online, Figma/Google Docs). Khi lên production, đừng quên 5 mảnh ghép bắt buộc: `wss://` (TLS), kiểm tra `Origin` chống CSWSH, Ping/Pong + Jitter Reconnect, kiểm soát Backpressure và Message Bus (Redis/NATS/Kafka).',
      visibleNodes: ['userA', 'userB', 'lb', 'ws1', 'ws2', 'redis'],
      packets: [
        { from: 'userA', to: 'ws1', type: 'event', label: 'WSS Full-Duplex' },
        { from: 'ws2', to: 'userB', type: 'event', label: 'Scale qua Redis Pub/Sub' },
      ],
      metrics: { 'Thực hành': 'WebSocket Heartbeat Simulator', 'Bảo mật': 'wss:// + kiểm tra Origin' },
    },
  ],
  theory: {
    intro:
      'WebSocket (RFC 6455) ra đời để chấm dứt mọi thủ thuật chắp vá trên HTTP: chỉ sau duy nhất 1 bắt tay nâng cấp HTTP Upgrade, Client và Server sở hữu ngay một đường ống TCP hai chiều toàn phần (Full-Duplex) với độ trễ và chi phí khung truyền cực thấp.',
    beginnerAnalogy: {
      headline: 'WebSocket giống "Cuộc gọi điện thoại 2 chiều thông suốt", còn scale nhiều Server giống "Tổng đài nội bộ có hệ thống loa liên phòng"!',
      story:
        '- **HTTP bình thường:** Giống gửi thư bưu điện — mỗi câu hỏi đều phải ghi lại đầy đủ họ tên, địa chỉ người gửi/nhận (Header ~800 byte) lên phong bì.\n- **WebSocket:** Bạn nhấc máy gọi đúng 1 lần (`101 Switching Protocols`). Đầu dây bên kia vừa bấm nghe, đường dây mở thông suốt 2 chiều: hai người nói chuyện, ngắt lời, cười đùa **cùng một lúc** mà không cần đọc lại địa chỉ trước mỗi câu!\n- **Ping/Pong:** Nếu đầu dây bên kia im lặng lâu quá, bạn hỏi *"Alo còn nghe không?"* (Ping) → bên kia đáp *"Vẫn nghe!"* (Pong). Nếu gọi 2 lần không thấy thưa, bạn biết đã mất sóng và gác máy.\n- **Redis Pub/Sub + Sổ ghi chép:** Công ty có 2 cô trực tổng đài (`WS #1` và `WS #2`). Anh An đang giữ máy ở bàn cô #1, chị Bình giữ máy ở bàn cô #2. Trước khi cô #1 đọc tin qua loa liên phòng (Redis Pub/Sub) sang bàn cô #2, cô #1 luôn **ghi vào sổ nhật ký chung (Database)** để lỡ chị Bình vừa cúp máy thì lát nữa gọi lại vẫn đọc đủ không sót câu nào!',
      mapping: [
        { realLife: 'Bấm gọi & đầu kia nhấc máy giữ dây', techConcept: 'HTTP `Upgrade: websocket` → `101`', meaning: 'Bắt tay ban đầu qua cổng 80/443 rồi chuyển hẳn sang giao thức WebSocket.' },
        { realLife: 'Nói song song 2 chiều không đọc lại địa chỉ', techConcept: 'Full-Duplex Framing (2–14 byte)', meaning: 'Hai bên tự do đẩy Text hoặc Binary bất cứ lúc nào với overhead gần như bằng 0.' },
        { realLife: 'Lâu lâu hỏi "Alo còn nghe không?"', techConcept: 'Ping (`0x9`) / Pong (`0xA`) Frames', meaning: 'Phát hiện kết nối đã chết ngầm (Half-open TCP) và giữ NAT/Proxy không cắt dây.' },
        { realLife: 'Hệ thống loa liên phòng giữa các tổng đài', techConcept: 'Redis Pub/Sub / NATS / Kafka', meaning: 'Định tuyến tin nhắn thời gian thực giữa nhiều WebSocket Server chạy song song.' },
        { realLife: 'Ghi vào sổ nhật ký chung trước khi đọc loa', techConcept: 'Persist to DB trước khi `PUBLISH`', meaning: 'Đảm bảo tin nhắn không bị mất nếu người nhận đang offline đúng lúc phát tin.' },
      ],
    },
    sections: [
      {
        heading: '1. Giải phẫu bắt tay `101 Switching Protocols` (RFC 6455)',
        paragraphs: [
          'Để chắc chắn cả Client lẫn Server đều thực sự hiểu WebSocket (tránh các proxy HTTP cũ cache nhầm phản hồi), Client sinh một chuỗi ngẫu nhiên 16 byte mã hóa Base64 gửi trong `Sec-WebSocket-Key`. Server nối chuỗi này với hằng số GUID cố định theo RFC (`258EAFA5-E914-47DA-95CA-C5AB0DC85B11`), băm SHA-1 rồi mã hóa Base64 trả về trong `Sec-WebSocket-Accept`:',
        ],
        code: {
          language: 'http',
          caption: 'Bắt tay nâng cấp HTTP/1.1 → WebSocket (RFC 6455)',
          content: `# Client -> Server
GET /chat HTTP/1.1
Host: chat.zalo.me
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Origin: https://chat.zalo.me

# Server -> Client
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=`,
        },
        bullets: [
          '**Lưu ý quan trọng về Nginx Reverse Proxy:** Vì `Upgrade` và `Connection` là **Hop-by-Hop headers**, Nginx mặc định (giao tiếp upstream bằng HTTP/1.0) sẽ **vứt bỏ chúng**! Bạn bắt buộc phải cấu hình 3 dòng: `proxy_http_version 1.1;`, `proxy_set_header Upgrade $http_upgrade;` và `proxy_set_header Connection "upgrade";`.',
        ],
      },
      {
        heading: '2. Bên trong một WebSocket Frame: Tại sao Header chỉ nặng 2–14 byte?',
        paragraphs: [
          'Sau khi chuyển sang giao thức WebSocket, dữ liệu không còn chia thành Request/Response nữa mà được đóng thành từng **Frame nhị phân siêu gọn**. Byte đầu tiên chứa cờ `FIN` (báo đã hết bản tin chưa) và 4-bit `Opcode` quy định loại khung: `0x1` (UTF-8 Text), `0x2` (Binary), `0x8` (Close), `0x9` (Ping), `0xA` (Pong). Byte thứ hai chứa cờ `MASK` và độ dài payload (7-bit cho gói ≤ 125 byte, mở rộng 16-bit hoặc 64-bit cho gói lớn hơn).',
        ],
        bullets: [
          '**Client-to-Server Masking (bắt buộc):** Mọi khung dữ liệu từ trình duyệt gửi lên Server đều phải XOR với khóa 4 byte ngẫu nhiên (tổng header 6–14 byte). Lý do thiết kế cực hay: ngăn chặn kẻ tấn công gửi payload giả mạo HTTP Request đánh lừa các proxy trung gian cổ đại gây đầu độc cache (Cache Poisoning). Chiều Server → Client không cần mask nên header tối thiểu chỉ **2 byte**!',
          '**Sức mạnh Binary gốc:** Khác SSE chỉ gửi chữ, WebSocket gửi trực tiếp `ArrayBuffer` / Protobuf / MessagePack — giúp các ứng dụng như Figma, Discord hay game online giảm 50–70% băng thông và tốc độ phân tích nhanh gấp nhiều lần `JSON.parse()`.',
        ],
      },
      {
        heading: '3. Ping/Pong Heartbeat, Half-open TCP & Exponential Backoff + Jitter',
        paragraphs: [
          'Trong mạng di động 4G/5G hoặc Wi-Fi quán cà phê, kết nối thường đứt đột ngột mà không kịp gửi gói `TCP FIN` (trạng thái **Half-open TCP**). Nếu chỉ dựa vào `ws.on("close")`, Server sẽ giữ hàng nghìn socket xác sống (zombie) gây tràn RAM và báo sai trạng thái Online. Do đó chuẩn RFC 6455 tích hợp sẵn cặp khung điều khiển **Ping (`0x9`) / Pong (`0xA`)** — Server gửi Ping mỗi 25–30s; nếu quá 10s không có Pong thì ép đóng socket.',
          'Ở chiều ngược lại, khi 50.000 người dùng cùng bị rớt kết nối do Server vừa khởi động lại, nếu mọi Client đều code cứng `setTimeout(reconnect, 2000)` thì đúng 2 giây sau 50.000 máy lại đồng loạt dội bão bắt tay TLS + xác thực JWT đánh sập Server lần nữa! Phải luôn kết hợp **Exponential Backoff** (`1s → 2s → 4s → 8s → tối đa 30s`) kèm **Random Jitter** để giãn đều nhịp nối lại.',
        ],
      },
      {
        heading: '4. Kiến trúc mở rộng ngang đạt 1.000.000 kết nối WebSocket đồng thời',
        paragraphs: [
          'Mở rộng một hệ thống Stateful như WebSocket khó hơn REST API stateless gấp nhiều lần vì 5 nút thắt kỹ thuật sau cần được xử lý đồng bộ:',
        ],
        table: {
          headers: ['Nút thắt khi Scale', 'Nguyên nhân gốc rễ', 'Giải pháp chuẩn Production'],
          rows: [
            ['File Descriptor Limit', 'Linux mặc định giới hạn 1.024 socket mở trên mỗi tiến trình', 'Tăng `ulimit -n`, `fs.file-max` và dải ephemeral port lên 1.000.000+'],
            ['Phân phối tin chéo Server', 'User A gắn vào Node #1, User B gắn vào Node #2', 'Dùng **Redis Pub/Sub (Sharded Redis 7+)**, NATS hoặc bảng định tuyến gRPC'],
            ['Sticky Session (Socket.IO)', 'Socket.IO bắt tay ban đầu bằng HTTP Long-polling nhiều bước', 'Bật Sticky Session (Cookie / IP Hash) trên Load Balancer ở giai đoạn Handshake'],
            ['Deploy không rớt hàng loạt', 'Restart 1 node cắt đứt 50.000 kết nối cùng một tích tắc', 'Tách Edge WS Gateway khỏi Business Logic; đóng xoay vòng (Staggered Drain) + Jitter'],
            ['Mất tin khi user Offline', 'Redis Pub/Sub là Fire-and-Forget, không lưu tin cũ', 'Luôn **ghi DB trước** → `PUBLISH` Redis → nếu offline chuyển sang FCM/APNs Push'],
          ],
        },
      },
      {
        heading: '5. Bảo mật (CSWSH, Thu hồi phiên) & Kiểm soát Backpressure chống OOM',
        paragraphs: [
          'Hai lỗ hổng vận hành nghiêm trọng nhất trên hệ thống WebSocket thực tế nằm ở **xác thực** và **bộ nhớ gửi (send buffer)**:',
        ],
        bullets: [
          '**Chống CSWSH (Cross-Site WebSocket Hijacking):** Trình duyệt **KHÔNG chạy CORS Preflight** để chặn WebSocket, nhưng lại tự động gửi kèm Cookie đăng nhập trong bước bắt tay `101`! Nếu Server không kiểm tra nghiêm ngặt header **`Origin`** (hoặc không dùng One-time Auth Ticket cấp qua REST API có bảo vệ CSRF), một trang web độc hại có thể mở `new WebSocket("wss://bank.vn/ws")` và chiếm quyền điều khiển toàn bộ phiên chat/giao dịch của nạn nhân.',
          '**Thu hồi phiên giữa chừng (Session Revocation):** Vì xác thực chỉ chạy đúng 1 lần lúc bắt tay `101`, nếu người dùng bị khóa tài khoản hoặc đổi mật khẩu khi kết nối WebSocket đã mở từ 2 tiếng trước, kết nối đó vẫn tiếp tục hoạt động trái phép! Phải bắn sự kiện `session:revoked:<userId>` qua Redis Pub/Sub để WS Gateway lập tức gọi `ws.close(4001, "Unauthorized")`.',
          '**Chống tràn RAM vì Slow Consumer:** Nếu phòng livestream bắn 100 bình luận/giây mà một số khách dùng mạng 3G yếu không kịp đọc, dữ liệu tồn đọng phình to trong send buffer gây OOM-Kill toàn bộ Server. Bắt buộc kiểm tra **`ws.bufferedAmount`** — vượt ngưỡng (ví dụ 256 KB) thì bỏ bớt tin ít quan trọng (drop) hoặc ngắt socket chậm.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'CSWSH — Cross-Site WebSocket Hijacking (Tấn công mượn danh WebSocket)',
        scenario: 'Server xác thực WebSocket chỉ dựa vào Cookie phiên đăng nhập nhưng **quên kiểm tra header `Origin`** trong bước bắt tay `101`.',
        impact: 'Trang web độc hại bất kỳ có thể gọi `new WebSocket("wss://app.vn/ws")` khiến trình duyệt tự đính kèm Cookie nạn nhân → kẻ tấn công đọc sạch dữ liệu nhạy cảm và gửi lệnh giả mạo!',
        mitigation: 'Bắt buộc kiểm tra whitelist header **`Origin`** phía Server khi nâng cấp kết nối, kết hợp dùng One-time Auth Ticket sống 10 giây cấp qua REST API.',
      },
      {
        title: 'Tràn bộ nhớ (OOM) vì Client mạng yếu (Slow Consumer / Backpressure)',
        scenario: 'Phòng livestream 50.000 mắt xem bắn 100 bình luận/giây xuống tất cả socket; có 2.000 máy mạng 3G yếu không đọc kịp dữ liệu.',
        impact: 'Dữ liệu chưa gửi được xếp hàng đầy kín send buffer trong RAM Server → chỉ sau vài phút nhân Linux giết tiến trình (OOM-Kill), đánh sập luôn 48.000 người đang xem mượt!',
        mitigation: 'Giám sát `ws.bufferedAmount` trước khi gửi: nếu vượt ngưỡng (ví dụ 256 KB), chủ động bỏ qua các gói ít quan trọng (thả tim, bình luận trôi) hoặc ngắt socket chậm để bảo vệ cả cụm.',
      },
      {
        title: 'Mất tin nhắn do tin tưởng Redis Pub/Sub thuần mà không lưu DB trước',
        scenario: 'Hệ thống chat nhận tin từ An ở Node 1 rồi bắn thẳng `PUBLISH` lên Redis Pub/Sub cho Bình ở Node 2 (chỉ lưu DB bất đồng bộ sau đó hoặc không lưu). Đúng tích tắc đó Bình đi vào thang máy mất mạng 3 giây.',
        impact: 'Redis Pub/Sub gửi đi không thấy subscriber nào nhận nên **vứt bỏ luôn tin nhắn** — khi Bình có mạng lại hoàn toàn không thấy tin nhắn đó!',
        mitigation: 'Luôn tuân thủ thứ tự bất di bất dịch: ghi tin nhắn vào Database (kèm `client_msg_id` chống trùng) → trả ACK cho người gửi → `PUBLISH` qua Redis; khi người nhận reconnect luôn gọi API sync bù mọi tin nhắn mới hơn mốc `last_msg_id`.',
      },
      {
        title: 'Bão Reconnect đánh sập DB xác thực khi Deploy hoặc Restart 1 Node',
        scenario: '1 WS Server đang giữ 60.000 kết nối bị restart đột ngột; cả 60.000 điện thoại chạy `setTimeout(connect, 1000)` không có Jitter.',
        impact: 'Đúng 1 giây sau, 60.000 lượt bắt tay TLS + truy vấn DB kiểm tra user/token ập xuống cùng lúc làm sập dây chuyền các node còn lại (Cascading Failure).',
        mitigation: 'Client bắt buộc dùng Exponential Backoff + Random Jitter; Server deploy bằng chiến lược Staggered Drain (đóng từ từ 1.000–2.000 socket/giây) và xác thực bằng JWT/Redis cache thay vì đánh thẳng xuống DB chính.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phát hiện người dùng đã mất mạng / tắt app đột ngột',
        junior: 'Chỉ lắng nghe `ws.on("close")` → khi khách rớt 4G đột ngột, danh sách bạn bè vẫn báo "Đang online" suốt nhiều giờ và socket chiếm RAM mãi.',
        senior: 'Chạy vòng lặp **Ping/Pong Heartbeat** (25s ping, 10s timeout) để phát hiện Half-open TCP, gọi `terminate()` dọn sạch socket và cập nhật trạng thái Offline chuẩn xác.',
      },
      {
        topic: 'Hiểu đúng vai trò của Redis Pub/Sub trong hệ thống Chat',
        junior: 'Nghĩ rằng đẩy tin vào Redis Pub/Sub là an toàn tuyệt đối, không bao giờ mất tin nhắn.',
        senior: 'Hiểu rõ Redis Pub/Sub là **Fire-and-Forget**: luôn ghi Database (hoặc Kafka/Redis Streams) trước để đảm bảo độ bền, rồi mới dùng Pub/Sub để đẩy real-time tới các node đang online.',
      },
      {
        topic: 'Xử lý thu hồi quyền khi User đổi mật khẩu hoặc bị khóa tài khoản',
        junior: 'Chỉ kiểm tra JWT lúc bắt tay `101` ban đầu → tài khoản bị khóa rồi nhưng kết nối WebSocket cũ vẫn nhắn tin và đọc dữ liệu tiếp suốt nhiều tiếng!',
        senior: 'Phát sự kiện nội bộ `session:revoked:<userId>` qua Redis Pub/Sub tới toàn bộ WS Gateway để lập tức ngắt các socket đang mở của user đó bằng mã đóng `4001`.',
      },
      {
        topic: 'Kiến trúc triển khai khi team có nhiều dịch vụ nghiệp vụ',
        junior: 'Nhét cả logic WebSocket lẫn nghiệp vụ đơn hàng/thanh toán chung 1 monolith — mỗi lần sửa 1 dòng code nhỏ deploy lại là 50.000 người rớt chat hàng loạt.',
        senior: 'Tách riêng tầng **Edge WebSocket Gateway (Stateful)** mỏng nhẹ chỉ làm nhiệm vụ giữ socket + Ping/Pong, còn các dịch vụ nghiệp vụ (Stateless) phía sau tự do deploy 50 lần/ngày không làm rớt bất kỳ kết nối nào.',
      },
    ],
    myths: [
      {
        myth: 'WebSocket nhanh hơn HTTP vì nó chạy trên UDP thay vì TCP.',
        truth:
          'Sai! WebSocket chạy 100% trên **TCP** (giống HTTP/1.1 và HTTP/2) nên đảm bảo thứ tự gói tin và không mất gói. Nó nhanh và nhẹ hơn HTTP nhờ **không phải lặp lại bắt tay và giảm kích thước header mỗi khung xuống chỉ 2–14 byte**.',
      },
      {
        myth: 'Dùng thư viện Socket.IO nghĩa là đang dùng WebSocket chuẩn trình duyệt.',
        truth:
          'Socket.IO là một **thư viện ứng dụng có giao thức riêng (Engine.IO)** bọc phía trên WebSocket để bổ sung fallback Long-polling, room và auto-reconnect. Client `new WebSocket()` thuần của trình duyệt KHÔNG thể nói chuyện trực tiếp với Socket.IO Server và ngược lại!',
      },
      {
        myth: 'Chính sách CORS của trình duyệt sẽ tự động ngăn trang web lạ kết nối WebSocket tới Server của mình.',
        truth:
          'Nguy hiểm chết người! Trình duyệt **không dùng CORS Preflight** cho WebSocket mà vẫn gửi Cookie như thường — nếu Server không tự xác minh header `Origin`, bạn dính ngay lỗ hổng **CSWSH**.',
      },
      {
        myth: 'Dự án nào có chữ "real-time" cũng nên dùng WebSocket cho chuyên nghiệp.',
        truth:
          'WebSocket mang theo gánh nặng vận hành Stateful rất lớn (Heartbeat, Sticky Session, Message Bus, Backpressure, Graceful Drain). Nếu chỉ cần đẩy thông báo 1 chiều hay streaming AI, **SSE trên HTTP/2** đơn giản và ổn định hơn rất nhiều.',
      },
    ],
    references: [
      { label: 'RFC 6455 — The WebSocket Protocol (Tài liệu chuẩn gốc)', url: 'https://datatracker.ietf.org/doc/html/rfc6455' },
      { label: 'OWASP — Cross-Site WebSocket Hijacking (CSWSH)', url: 'https://owasp.org/www-community/vulnerabilities/Cross-Site_WebSocket_Hijacking' },
      { label: 'MDN — The WebSocket API (Client Reference)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSocket' },
      { label: 'Nginx Documentation — WebSocket Proxying', url: 'https://nginx.org/en/docs/http/websocket.html' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo / Discord / Slack',
      tag: 'Messaging & Presence',
      title: 'Cách giữ hàng triệu kết nối chat đồng thời với độ trễ dưới 50 ms không rớt khi deploy',
      story:
        'Các nền tảng chat quy mô hàng chục triệu người dùng như Zalo, Discord hay Slack đều tách riêng một tầng **Edge WebSocket Gateway** chuyên biệt (thường viết bằng Go, Rust, Elixir hoặc C++) chỉ làm đúng việc giữ triệu kết nối TCP, giải nén Frame và duy trì Ping/Pong. Toàn bộ logic nghiệp vụ (Lưu DB, Anti-spam, Tìm kiếm, Push Notification) nằm ở các service stateless phía sau nối qua Message Bus (Kafka/NATS/Redis). Nhờ vậy, đội nghiệp vụ có thể deploy code mới liên tục cả ngày mà không làm rớt 1 kết nối chat nào!',
      takeaway: 'Ở quy mô lớn, nguyên tắc vàng là tách **WebSocket Gateway (Stateful)** khỏi **Business Logic Services (Stateless)**.',
    },
    {
      app: 'Figma / Google Docs',
      tag: 'Co-editing Binary',
      title: 'Di chuyển 20 con trỏ chuột mượt 60 khung hình/giây qua Binary WebSocket',
      story:
        'Khi 20 nhà thiết kế cùng kéo khung giao diện trên Figma, hàng trăm cập nhật tọa độ `(x, y)` và thao tác đồ họa bay 2 chiều mỗi giây. Figma sử dụng **Binary WebSocket** kết hợp cấu trúc đồng bộ CRDT nén chặt, giúp kích thước mỗi khung truyền chỉ vài chục byte thay vì JSON cồng kềnh, mang lại cảm giác mượt mà như phần mềm cài trực tiếp trên máy.',
      takeaway: 'Truyền **Binary Full-Duplex** tần suất cao là lợi thế tuyệt đối của WebSocket mà SSE và Polling không thể thay thế.',
    },
    {
      app: 'Shopee Live / TikTok Live',
      tag: 'High Fan-out & Backpressure',
      title: 'Xử lý 200.000 mắt xem thả tim & bình luận dồn dập mà không sập RAM Server',
      story:
        'Trong một phiên siêu sale 12.12 có 200.000 người xem cùng lúc, nếu bắn từng lượt thả tim lẻ tẻ xuống 200.000 socket thì hệ thống sập ngay vì fan-out quá lớn và hàng vạn máy 3G yếu gây tràn buffer. Các nền tảng livestream giải quyết bằng cách: (1) **Gom nhóm (Batching/Aggregation)** lượt thả tim mỗi 500 ms thành 1 gói tin tổng hợp duy nhất; (2) Phân tầng phân phối (Edge Fan-out); và (3) Kiểm tra `bufferedAmount` để chủ động bỏ bớt bình luận trôi cho các máy mạng yếu.',
      takeaway: 'Scale phòng đông người (Fan-out) không chỉ cần Redis Pub/Sub mà còn cần gom gói (Batching) và cắt tải Backpressure.',
    },
  ],
  lab: {
    folderPath: 'labs/m5-03-websocket-handshake',
    summary: 'Thử nghiệm cơ chế giữ sống kết nối (Ping/Pong Heartbeat) và tự động kết nối lại (Exponential Backoff + Jitter) trên **WebSocket Heartbeat Simulator**, sau đó tự tay kiểm chứng bắt tay `101 Switching Protocols` bằng `curl.exe`, `wscat` và Chrome DevTools.',
    tools: ['WebSocket Heartbeat Simulator', 'Windows PowerShell', 'curl.exe', 'Chrome DevTools (Network → WS)'],
    steps: [
      {
        title: 'Bước 1: Thử ngắt mạng & so sánh Jitter trên WebSocket Heartbeat Simulator',
        instruction: 'Bấm **Ngắt mạng** trên **WebSocket Heartbeat Simulator** ở phía trên để xem chu kỳ Ping/Pong phát hiện kết nối chết giả (Half-open) và kích hoạt Exponential Backoff. Thử bật/tắt tùy chọn **Jitter** để thấy sự khác biệt về độ giãn nhịp tái kết nối.',
      },
      {
        title: 'Bước 2: Quan sát trực tiếp bắt tay `101 Switching Protocols` bằng `curl.exe`',
        instruction: 'Chạy lệnh `curl.exe` dưới đây trong PowerShell để gửi đúng bộ Header nâng cấp RFC 6455 và xem Server trả về mã `101 Switching Protocols` kèm `Sec-WebSocket-Accept`.',
        command: 'curl.exe -i -N --max-time 3 -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" https://echo.websocket.events',
        expectedOutput: 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=',
        tip: 'Chú ý chuỗi `Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=` chính xác tuyệt đối với ví dụ chuẩn trong tài liệu RFC 6455!',
      },
      {
        title: 'Bước 3: Trò chuyện 2 chiều trực tiếp qua `wss://` bằng `wscat`',
        instruction: 'Dùng công cụ `wscat` (qua `npx`) trong PowerShell để mở kênh WebSocket thật tới Echo Server, gõ thử tin nhắn và nhận phản hồi tức thì (bấm Ctrl+C để thoát).',
        command: 'npx wscat -c wss://echo.websocket.events',
        expectedOutput: 'Connected (press CTRL+C to quit)\n< echo.websocket.events sponsored by Lob.com\n> Xin chao WebSocket 101!\n< Xin chao WebSocket 101!',
        tip: 'Bạn cũng có thể mở thư mục `labs/m5-03-websocket-handshake` để tự chạy WebSocket Server + Ping/Pong cục bộ trên máy!',
      },
      {
        title: 'Bước 4: Mở WebSocket ngay trong Chrome DevTools Console & soi tab WS',
        instruction: 'Mở Chrome DevTools (`F12`) → chuyển sang tab **Network** lọc mục **WS**, sau đó chạy đoạn JavaScript sau ở tab **Console** rồi bấm vào dòng `101` → tab con **Messages** để thấy mũi tên xanh (gửi lên) và đỏ (nhận về)!',
        command: 'const ws = new WebSocket("wss://echo.websocket.events"); ws.onopen = () => ws.send("Xin chao 101!"); ws.onmessage = (e) => console.log("Nhan lai:", e.data);',
        expectedOutput: 'Nhan lai: echo.websocket.events sponsored by Lob.com\nNhan lai: Xin chao 101!',
        tip: 'Thử mở tab Network → WS trên `chat.zalo.me` hoặc `figma.com` để quan sát cách các ứng dụng triệu người dùng truyền Text và Binary Frame ngoài đời thật!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng Redis Pub/Sub nối các WebSocket Server, ta vẫn bắt buộc phải lưu tin nhắn xuống Database trước khi `PUBLISH`?',
      'Vì sao trình duyệt không chạy CORS Preflight bảo vệ WebSocket, và cách ngăn chặn lỗ hổng CSWSH là gì?',
      'Khi đặt Nginx làm Reverse Proxy trước WebSocket Server, tại sao thiếu 3 chỉ thị Upgrade lại làm bước bắt tay `101` thất bại ngay lập tức?',
      'Nếu một kết nối WebSocket đã mở từ 2 tiếng trước nhưng tài khoản người dùng vừa bị khóa, làm sao bạn cắt ngay kết nối đó?',
    ],
  },
  quiz: [
    {
      id: 'm5-03-q1',
      kind: 'single',
      prompt: 'Mã trạng thái HTTP nào cho biết Server đã đồng ý nâng cấp kết nối từ HTTP sang WebSocket?',
      options: [
        '426 Upgrade Required',
        '101 Switching Protocols',
        '203 Non-Authoritative Information',
        '307 Temporary Redirect',
      ],
      correctIndex: 1,
      explanation: 'Theo RFC 6455, Server xác nhận chuyển đổi giao thức từ HTTP sang WebSocket bằng mã `101 Switching Protocols` kèm header `Upgrade: websocket` và `Sec-WebSocket-Accept`.',
    },
    {
      id: 'm5-03-q2',
      kind: 'single',
      prompt: 'Mục đích chính của cơ chế Ping / Pong Heartbeat trong WebSocket là gì?',
      options: [
        'Phát hiện kết nối chết ngầm (Half-open TCP) và giữ NAT/Proxy không cắt socket rảnh',
        'Thương lượng lại khóa phiên mã hóa TLS định kỳ để bảo vệ kênh `wss://` khỏi nghe lén đường truyền',
        'Đồng bộ mốc thời gian đồng hồ giữa Client và Server để sắp xếp đúng thứ tự tin nhắn chat',
        'Xác nhận lại quyền đăng nhập và làm mới JWT định kỳ trên kết nối WebSocket đang mở lâu dài',
      ],
      correctIndex: 0,
      explanation: 'Khi mạng rớt vật lý không kịp gửi `TCP FIN`, Ping/Pong giúp Server phát hiện sớm để dọn socket giải phóng RAM, đồng thời giữ bảng dịch NAT và Nginx timeout không đóng kết nối đang sống.',
    },
    {
      id: 'm5-03-q3',
      kind: 'incident',
      context: 'Ứng dụng chat chạy 1 Server WebSocket rất tốt. Khi công ty thêm Server WebSocket thứ 2 phía sau Nginx Load Balancer để chịu tải, anh An (nối vào Server 1) nhắn tin cho chị Bình (nối vào Server 2) nhưng chị Bình không bao giờ nhận được tin real-time — phải bấm F5 tải lại từ DB mới thấy.',
      prompt: 'Giải pháp kiến trúc chuẩn nhất để sửa lỗi này là gì?',
      options: [
        'Bật Sticky Session theo địa chỉ IP trên Nginx để mọi người dùng trong cùng phòng về chung node',
        'Bật chế độ HTTP/2 Multiplexing giữa Nginx và Backend để các Server tự chia sẻ chung socket',
        'Dùng Message Broker (như Redis Pub/Sub) làm cầu nối chuyển tiếp tin giữa các node',
        'Giảm chu kỳ Ping/Pong Heartbeat xuống 5 giây để Client tự động dò sang node chứa người nhận',
      ],
      correctIndex: 2,
      explanation: 'WebSocket là Stateful nên mỗi WS Server chỉ giữ các socket kết nối trực tiếp vào RAM của riêng mình. Cần một Message Broker chung (như Redis Pub/Sub) để định tuyến tin nhắn xuyên giữa các node.',
    },
    {
      id: 'm5-03-q4',
      kind: 'single',
      prompt: 'Vì sao ứng dụng WebSocket dùng Cookie để xác thực có thể dính lỗ hổng CSWSH (Cross-Site WebSocket Hijacking) nếu lập trình viên chủ quan?',
      options: [
        'Vì trình duyệt tự động vô hiệu hóa thuộc tính `HttpOnly` và `Secure` của Cookie khi mở `wss://`',
        'Vì giao thức WebSocket không truyền được trên TLS 1.3 nên kẻ tấn công dễ dàng đọc trộm Cookie',
        'Vì bước nâng cấp `101 Switching Protocols` tự động bỏ qua chính sách `SameSite` ở mọi trình duyệt',
        'Vì trình duyệt không chạy CORS Preflight cho WebSocket nhưng vẫn gửi kèm Cookie',
      ],
      correctIndex: 3,
      explanation: 'Same-Origin Policy không chặn một trang web độc hại khởi tạo `new WebSocket()` kèm Cookie của nạn nhân, do đó Server bắt buộc phải xác minh nghiêm ngặt header `Origin` (hoặc dùng One-time Auth Ticket).',
    },
    {
      id: 'm5-03-q5',
      kind: 'single',
      prompt: 'Nếu một nhóm nhỏ Client mạng 3G quá yếu không kịp đọc tin nhắn livestream 100 tin/giây trên WebSocket, rủi ro nghiêm trọng nhất đối với Server là gì?',
      options: [
        'Server tự động giảm tốc độ phát toàn bộ phòng livestream xuống theo tốc độ của máy mạng yếu nhất',
        'Kết nối TCP sẽ tự hạ cấp sang Short Polling trên toàn bộ các Client khác đang cùng xem phòng',
        'Send buffer của socket chậm phình to gây tràn RAM (OOM), kéo sập toàn bộ Server',
        'Redis Pub/Sub tự động khóa kênh phát sóng vì không nhận được gói ACK tầng ứng dụng từ Client',
      ],
      correctIndex: 2,
      explanation: 'Cần theo dõi backpressure (`ws.bufferedAmount`) và chủ động bỏ bớt tin ít quan trọng hoặc ngắt socket chậm để bảo vệ bộ nhớ chung của cả Server.',
    },
    {
      id: 'm5-03-q6',
      kind: 'incident',
      context: 'Khi chạy trực tiếp vào cổng `localhost:8080` của Node.js, ứng dụng WebSocket bắt tay `101` thành công mỹ mãn. Nhưng ngay khi đưa ra sau Nginx Reverse Proxy, mọi kết nối `wss://chat.app/ws` đều thất bại với lỗi `400 Bad Request` hoặc `502 Bad Gateway` ngay bước Handshake.',
      prompt: 'Nguyên nhân nào gây ra sự cố kinh điển này trên Nginx?',
      options: [
        'Nginx mặc định dùng HTTP/1.0 và bỏ header `Upgrade`/`Connection` khi proxy sang Backend',
        'Nginx mặc định bật `proxy_buffering on` nên chặn đứng gói tin bắt tay `101` không cho trả về Client',
        'Chứng chỉ TLS cổng 443 của Nginx không tương thích với khung dữ liệu nhị phân của RFC 6455',
        'Nginx đang thiếu cấu hình Sticky Session nên gửi gói tin bắt tay `101` sang hai node khác nhau',
      ],
      correctIndex: 0,
      explanation: '`Upgrade` và `Connection` là các Hop-by-Hop headers nên Nginx mặc định không chuyển tiếp chúng sang Backend. Phải khai báo rõ `proxy_http_version 1.1;`, `proxy_set_header Upgrade $http_upgrade;` và `proxy_set_header Connection "upgrade";`.',
    },
  ],
  interview: [
    {
      question: 'Tại sao khi đặt Nginx làm Reverse Proxy trước WebSocket Server, cấu hình mặc định lại làm WebSocket báo lỗi kết nối thất bại hoặc bị cắt đứt sau đúng 60 giây?',
      answer:
        'Có 2 nguyên nhân rõ ràng: (1) `Upgrade` và `Connection` là các **Hop-by-Hop Header** nên mặc định Nginx (chuyển tiếp upstream bằng HTTP/1.0) sẽ không gửi chúng tới Backend — bắt buộc phải cấu hình 3 dòng: `proxy_http_version 1.1;`, `proxy_set_header Upgrade $http_upgrade;`, `proxy_set_header Connection "upgrade";`. (2) Mặc định `proxy_read_timeout` của Nginx là **60 giây**, nên nếu kết nối im lặng quá 60s Nginx sẽ tự cắt ngang — cách chuẩn là chạy **Ping/Pong mỗi 25–30s** (nhỏ hơn `proxy_read_timeout 75s`) thay vì tăng timeout lên vô hạn.',
    },
    {
      question: 'Hãy thiết kế kiến trúc hệ thống Chat chịu tải 1.000.000 kết nối WebSocket đồng thời đảm bảo không mất tin nhắn và không rớt kết nối khi deploy code nghiệp vụ.',
      answer:
        'Tôi áp dụng kiến trúc 3 lớp tách biệt: (1) **Edge WebSocket Gateway (Stateful)** viết bằng Go/Rust/Elixir, tinh chỉnh Linux `ulimit -n` để mỗi node giữ 100k–200k socket, chỉ lo giải nén Frame, Ping/Pong và Backpressure; (2) **Business Logic Services (Stateless)** xử lý lưu trữ, kiểm duyệt, anti-spam — thoải mái deploy mà không chạm tới kết nối TCP của user; (3) **Lưu trữ & Định tuyến**: tin nhắn luôn ghi xuống Database (Cassandra/ScyllaDB/PostgreSQL sharded) trước để cấp `msg_id` và trả ACK, sau đó gửi qua **Redis Sharded Pub/Sub (hoặc bảng định tuyến `userId → gateway_node` qua gRPC)** tới đúng Gateway đang giữ socket người nhận; nếu offline thì đẩy sang hàng đợi FCM/APNs Push Notification.',
    },
    {
      question: 'WebSocket thuần khác Socket.IO ở điểm nào, và vì sao dùng Socket.IO phía sau Load Balancer lại hay gặp lỗi nếu quên bật Sticky Session?',
      answer:
        'WebSocket thuần (`ws://`/`wss://`) là chuẩn giao thức RFC 6455, bắt tay chỉ trong 1 HTTP Request `101`. Còn **Socket.IO** là thư viện tầng ứng dụng bọc bên trên (giao thức Engine.IO) để bổ sung room, auto-reconnect và fallback Long-polling. Khi khởi tạo, Socket.IO mặc định gửi **nhiều request HTTP Long-polling liên tiếp** mang cùng `sid` (session ID) trước khi nâng cấp lên WebSocket. Nếu Load Balancer chia vòng tròn (Round Robin) không có **Sticky Session**, request thứ 2 mang `sid` của Node 1 bị ném sang Node 2 không biết `sid` đó → lập tức văng lỗi `400 Session ID unknown`!',
    },
  ],
  deliverable: {
    title: 'Viết cấu hình Nginx Reverse Proxy & sơ đồ kiến trúc scale WebSocket Chat cho 200.000 người dùng',
    brief:
      'Hệ thống chat của bạn dự kiến đạt 200.000 kết nối WebSocket đồng thời (trải trên 4 node WS). Hãy trình bày:\n1) Đoạn cấu hình Nginx Reverse Proxy chuẩn hỗ trợ `wss://` không bị cắt sau 60s\n2) Luồng đi chi tiết của 1 tin nhắn từ User A (Node 1) tới User B (Node 3) đảm bảo không mất tin ngay cả khi B đang offline\n3) Chiến lược bảo mật Handshake, kiểm soát Backpressure và Zero-downtime Deploy chống bão Reconnect.',
    rubric: [
      '25% Cấu hình Nginx chuẩn xác 3 chỉ thị Upgrade (`proxy_http_version 1.1`, `Upgrade`, `Connection`) và giải thích phối hợp giữa `proxy_read_timeout` với chu kỳ Ping/Pong',
      '25% Mô tả đúng thứ tự bền vững: lưu DB trước (kèm `client_msg_id` idempotency) → trả ACK cho A → `PUBLISH` Redis Pub/Sub → Node 3 đẩy cho B (nếu offline bắn FCM/APNs Push)',
      '25% Bảo mật & ổn định: xác minh `Origin` chống CSWSH, sự kiện `session:revoked` cắt phiên bị khóa, kiểm tra `bufferedAmount` xử lý Slow Consumer',
      '25% Zero-downtime Deploy: rút kết nối từ từ theo từng đợt (Staggered Drain) trên node cũ kết hợp Exponential Backoff + Random Jitter phía Client',
    ],
    sampleSolution:
      '- **1) Cấu hình Nginx Reverse Proxy chuẩn:**\n  `location /ws {`\n  `  proxy_pass http://ws_backend;`\n  `  proxy_http_version 1.1;`\n  `  proxy_set_header Upgrade $http_upgrade;`\n  `  proxy_set_header Connection "upgrade";`\n  `  proxy_set_header Host $host;`\n  `  proxy_read_timeout 75s;`\n  `}`\n  Kết hợp Ping/Pong mỗi 25s (timeout 10s) để giữ kết nối sống mãi qua Nginx 75s nhưng vẫn phát hiện socket chết trong dưới 35s.\n- **2) Luồng tin nhắn bền vững (An ở Node 1 → Bình ở Node 3):**\n  (a) An gửi frame kèm `client_msg_id` chống gửi trùng; (b) Node 1 lưu thành công xuống Database, sinh `server_msg_id` và trả ACK ngay cho An; (c) Node 1 `PUBLISH user:binh` lên Redis Pub/Sub; (d) Node 3 (đang `SUBSCRIBE user:binh`) nhận được sau < 2 ms và đẩy xuống socket của Bình; nếu Redis báo `0` subscriber (Bình offline), đẩy sang hàng đợi gửi Push Notification và khi Bình mở lại app sẽ gọi API sync bù mọi tin có `id > last_msg_id`.\n- **3) Bảo mật, Backpressure & Zero-downtime Deploy:**\n  Kiểm tra whitelist `Origin` + One-time Auth Ticket lúc bắt tay `101`; lắng nghe kênh `session:revoked` để cắt ngay phiên bị khóa (`code 4001`); kiểm tra `ws.bufferedAmount > 256KB` để drop gói phụ/ngắt Slow Consumer. Khi deploy, đưa cụm node mới lên nhận kết nối mới, node cũ đóng xoay vòng 2.000 socket/giây kèm Client Backoff + Random Jitter để tránh đánh sập DB/Auth.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nhiều team dùng Redis Pub/Sub để broadcast mọi tin nhắn tới toàn bộ 20 WS Server. Nếu mở rộng lên 100 WS Server, cách "mọi node đều nhận mọi tin" sẽ vỡ ở đâu và bạn cải tiến thế nào?',
      expectedPoints:
        'Nếu broadcast mù tới cả 100 node, băng thông mạng nội bộ và CPU lọc bỏ 99% tin thừa sẽ tăng tuyến tính `O(N)` và nghẽn cổ chai ở Redis single-thread. Cách cải tiến: (1) Chỉ `SUBSCRIBE` đúng kênh của các `userId`/`roomId` thực sự đang kết nối trên node đó; (2) Dùng **Redis 7+ Sharded Pub/Sub (`SPUBLISH`/`SSUBSCRIBE`)** để phân tán tải trên Redis Cluster; hoặc (3) Ở quy mô siêu lớn, lưu bảng ánh xạ `userId → gateway_node_id` trong Redis và gọi thẳng gRPC tới đúng 1 node giữ socket của người nhận.',
    },
    {
      role: 'Security Lead',
      question: 'Nếu người dùng bị thu hồi quyền (bị khóa tài khoản hoặc vừa đổi mật khẩu) nhưng kết nối WebSocket của họ đã bắt tay thành công từ 2 tiếng trước và vẫn đang mở, điều gì xảy ra và xử lý thế nào?',
      expectedPoints:
        'Vì bước xác thực chỉ diễn ra một lần lúc bắt tay `101 Switching Protocols`, kết nối WebSocket cũ sẽ **vẫn tiếp tục gửi và nhận dữ liệu trái phép**! Cách khắc phục bắt buộc: ngay khi dịch vụ Auth khóa tài khoản hoặc đổi mật khẩu, phát một sự kiện nội bộ `session:revoked:<userId>` qua Redis Pub/Sub (hoặc Kafka) tới toàn bộ các WS Gateway để tìm đúng các socket của user đó và gọi ngay `socket.close(4001, "Session revoked")`.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Khi chạy sự kiện livestream Flash Sale 100.000 người dùng trên 4 WebSocket Server, bạn giám sát những chỉ số (metrics) nào để phát hiện sự cố TRƯỚC khi hệ thống sập OOM?',
      expectedPoints:
        'Theo dõi sát 5 nhóm metric cốt lõi: (1) **Active connections & File Descriptors (`fd_used / fd_max`)** để cảnh báo sớm khi tiến gần giới hạn `ulimit`; (2) **Send buffer size (`bufferedAmount` P95/P99)** để phát hiện Slow Consumer đang làm phình RAM; (3) **Event Loop Lag (hoặc Goroutine count / GC pause)** để biết node bắt đầu xử lý không kịp; (4) **Ping/Pong RTT & Disconnect rate** để phát hiện lỗi mạng/Proxy cắt sớm; và (5) **Redis Pub/Sub CPU & Output Buffer** chống nghẽn tầng trung gian.',
    },
  ],
};

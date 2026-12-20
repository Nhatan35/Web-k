import type { Lesson } from '../../types';

export const m5_05_mobile_flaky: Lesson = {
  slug: 'm5-05-mobile-flaky',
  module: 5,
  order: 5,
  code: '5.5',
  title: 'Mạng di động & kết nối không ổn định',
  subtitle: 'Thiết kế ứng dụng sống sót qua thang máy, hầm gửi xe và cú chuyển Wi-Fi → 4G nhờ Hàng đợi Offline (Outbox), chống trùng tin (`client_msg_id`), giữ thứ tự và Exponential Backoff.',
  minutes: 16,
  level: 'intermediate',
  outcomes: [
    'Giải thích vì sao mạng di động (4G/5G, thang máy, đổi trạm BTS) gây mất gói, đứt TCP ngầm và gửi trùng dữ liệu',
    'Thiết kế mô hình Offline Outbox Queue + Optimistic UI để người dùng bấm gửi ngay cả khi không có sóng',
    'Áp dụng `client_msg_id` (Idempotency Key) chống gửi trùng tin nhắn và đơn hàng khi Client tự động gửi lại (retry)',
    'Hiểu cách đảm bảo thứ tự tin nhắn (Sequence Number) và dùng Exponential Backoff + Jitter tránh đánh sập Server khi mạng hồi phục',
  ],
  nodes: [
    { id: 'phone', kind: 'phone', label: 'App Di Động', sublabel: 'Outbox Queue (SQLite)', x: 130, y: 230 },
    { id: 'isp', kind: 'isp', label: 'Mạng 4G / Wi-Fi', sublabel: 'Thang máy / Đổi IP', x: 375, y: 230 },
    { id: 'server', kind: 'server', label: 'Chat / Order API', sublabel: 'Dedup & Sequence', x: 635, y: 230 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'UNIQUE(client_msg_id)', x: 870, y: 230 },
  ],
  edges: [
    { from: 'phone', to: 'isp', label: 'Sóng chập chờn', dashed: true },
    { from: 'isp', to: 'server', label: 'TLS / WSS' },
    { from: 'server', to: 'db', label: 'Insert & Seq#' },
  ],
  steps: [
    {
      title: 'Tình huống thực tế: Bạn vừa bấm gửi tin nhắn thì bước vào thang máy!',
      shortTitle: 'Vào thang máy',
      phase: 'problem',
      body: 'Điện thoại mất sóng đột ngột hoặc vừa chuyển từ Wi-Fi công ty sang 4G Viettel (địa chỉ IP đổi ngay lập tức → kết nối TCP/WebSocket cũ chết đứng). Nếu app gửi trực tiếp không có hàng đợi, tin nhắn của bạn **bốc hơi sạch** hoặc ứng dụng hiện lỗi đỏ chói!',
      visibleNodes: ['phone', 'isp', 'server'],
      highlight: ['isp'],
      packets: [
        { from: 'phone', to: 'isp', type: 'request', label: 'Gửi: "Anh tới sảnh rồi"' },
        { from: 'isp', to: 'server', type: 'lost', label: 'Mất sóng thang máy!' },
      ],
      metrics: { 'Kết nối TCP cũ': 'Chết ngầm (Half-open)', 'Trải nghiệm xấu': 'Mất trắng tin nhắn' },
    },
    {
      title: 'Giải pháp 1: Lưu vào Hàng đợi Offline (Outbox) & hiện UI tức thì (Optimistic UI)',
      shortTitle: 'Outbox Queue',
      phase: 'solution',
      body: 'Trước khi chạm tới mạng, App sinh một mã duy nhất toàn cục **`client_msg_id = uuid_7f9a`**, lưu tin nhắn vào cơ sở dữ liệu cục bộ (SQLite/IndexedDB) với trạng thái `PENDING`, rồi **hiện ngay lên màn hình** kèm biểu tượng đồng hồ nhỏ (`⏱ Đang gửi...`).',
      visibleNodes: ['phone', 'isp', 'server'],
      highlight: ['phone'],
      packets: [
        { from: 'phone', to: 'phone', type: 'event', label: 'Lưu SQLite Outbox (id: uuid_7f9a)' },
      ],
      metrics: { 'Độ trễ UI': '0 ms (Optimistic)', 'Tắt app mở lại': 'Tin vẫn còn trong Outbox' },
    },
    {
      title: 'Giải pháp 2: Reconnect thông minh bằng Exponential Backoff + Jitter',
      shortTitle: 'Backoff+Jitter',
      phase: 'solution',
      body: 'Trong thang máy, App KHÔNG thử nối lại điên cuồng 10 lần/giây (vừa đốt pin vừa tạo bão DDoS khi cả tòa nhà ra khỏi thang máy). Thay vào đó App chờ tăng dần theo hàm mũ: **1s → 2s → 4s → 8s → 16s** cộng thêm một độ lệch ngẫu nhiên (**Jitter**), và nghe sự kiện OS báo có sóng trở lại để nối ngay!',
      visibleNodes: ['phone', 'isp', 'server'],
      highlight: ['phone', 'isp'],
      packets: [
        { from: 'phone', to: 'isp', type: 'syn', label: 'Thử lại sau 1.3s → 2.7s → 4.1s...' },
        { from: 'isp', to: 'server', type: 'syn', label: 'Ra khỏi thang máy: Có 4G → Nối lại!' },
      ],
      metrics: { 'Tiết kiệm pin': 'Rất cao', 'Chống bão Server': 'Random Jitter' },
    },
    {
      title: 'Cạm bẫy kinh điển: Server ĐÃ nhận tin, nhưng gói ACK bị rớt trên đường về!',
      shortTitle: 'Rớt gói ACK',
      phase: 'problem',
      body: 'Lần gửi đầu tiên thực ra đã tới Server và lưu vào DB xong, nhưng đúng lúc Server trả `ACK` về thì mạng chớp tắt! App không thấy `ACK` nên tưởng thất bại và **gửi lại lần 2**. Nếu không chống trùng, người nhận sẽ nhận 2 tin giống hệt nhau (hoặc tệ hơn: bị trừ tiền 2 lần)!',
      callouts: [
        {
          kind: 'key',
          title: 'At-least-once + Deduplication = Exactly-once hiệu quả',
          text: 'Trên mạng không tin cậy, không thể tránh việc gửi lặp; ta biến việc gửi lặp thành vô hại bằng `client_msg_id`!',
        },
      ],
      visibleNodes: ['phone', 'isp', 'server', 'db'],
      highlight: ['isp', 'server'],
      packets: [
        { from: 'phone', to: 'server', type: 'request', label: 'Lần 1: uuid_7f9a' },
        { from: 'server', to: 'db', type: 'event', label: 'INSERT thành công (seq #501)' },
        { from: 'server', to: 'isp', type: 'lost', label: 'ACK bị rớt mất!' },
        { from: 'phone', to: 'server', type: 'request', label: 'Lần 2 (Retry): vẫn là uuid_7f9a!' },
      ],
      metrics: { 'Rủi ro nếu thiếu ID': 'Trùng tin / Trùng đơn hàng' },
    },
    {
      title: 'Giải pháp 3: Chống trùng bằng `UNIQUE(client_msg_id)` & Gắn số thứ tự Server',
      shortTitle: 'Chống trùng',
      phase: 'solution',
      body: 'Server tra DB thấy `uuid_7f9a` đã tồn tại (nhờ ràng buộc `UNIQUE`), lập tức **bỏ qua không chèn lại** mà trả ngay lại `ACK (seq #501)` cũ. App đánh dấu tin đã gửi xong (`✓✓`) và sắp xếp hội thoại theo số thứ tự **`server_seq`** thay vì đồng hồ điện thoại (vốn hay chạy sai giờ)!',
      visibleNodes: ['phone', 'isp', 'server', 'db'],
      highlight: ['db', 'server', 'phone'],
      packets: [
        { from: 'server', to: 'db', type: 'request', label: 'Kiểm tra UNIQUE(uuid_7f9a) → Đã có!' },
        { from: 'server', to: 'phone', type: 'response', label: 'ACK { id: uuid_7f9a, seq: 501 }' },
      ],
      metrics: { 'Tin nhắn trùng': '0 tin', 'Thứ tự chuẩn': 'Theo Server Seq #' },
    },
    {
      title: 'Tóm tắt: Tư duy "Offline-First" là tiêu chuẩn của App Di động chuyên nghiệp',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Mạng di động mặc định là **chập chờn và mất gói**. 4 trụ cột bắt buộc gồm: (1) **Outbox Queue** cục bộ, (2) **Exponential Backoff + Jitter**, (3) **`client_msg_id` (Idempotency)** chống trùng lặp, và (4) **Server Sequence + Delta Sync** để đồng bộ bù các tin bỏ lỡ khi mất sóng.',
      visibleNodes: ['phone', 'isp', 'server', 'db'],
      packets: [
        { from: 'phone', to: 'server', type: 'request', label: 'Sync bù: GET /messages?after_seq=501' },
        { from: 'server', to: 'phone', type: 'response', label: 'Trả đủ #502, #503 theo đúng thứ tự' },
      ],
      metrics: { 'Độ tin cậy': 'Không mất, không trùng, đúng thứ tự' },
    },
  ],
  theory: {
    intro:
      'Trên máy tính văn phòng có cáp quang, kết nối mạng hiếm khi đứt. Nhưng trên điện thoại di động — nơi 75% lưu lượng Internet Việt Nam diễn ra — người dùng liên tục bước vào thang máy, hầm gửi xe, di chuyển qua các trạm phát sóng BTS và chuyển đổi giữa Wi-Fi ↔ 4G/5G. Một kiến trúc chỉ chạy tốt trên Wi-Fi sẽ sụp đổ ngoài đời thực.',
    beginnerAnalogy: {
      headline: 'Gửi tin nhắn qua mạng di động giống "Nhờ shipper chạy xe trong trời bão lũ"!',
      story:
        '- **Outbox Queue (Hộp thư đi):** Thay vì cứ đứng ngoài mưa gào lên rồi quên mất mình định nói gì, bạn viết sẵn bức thư bỏ vào túi chống nước có đánh số thứ tự gửi (`SQLite Outbox`), rồi hiển thị ngay trên sổ tay là *"Đang chờ shipper giao"*.\n- **Mã chống trùng (`client_msg_id`):** Trên phong bì bạn đóng con dấu mã đơn duy nhất `#7F9A`. Nhỡ shipper giao xong nhưng điện thoại hết pin không kịp nhắn báo về, bạn nhờ shipper thứ 2 mang bản sao y hệt đóng dấu `#7F9A` tới. Người nhận nhìn thấy dấu `#7F9A` đã có trong sổ thì cười bảo *"Mình nhận rồi nhé!"* — không bao giờ tính thành 2 đơn hàng!\n- **Exponential Backoff + Jitter:** Nếu gọi tổng đài bị bận do bão, bạn không bấm gọi lại liên tiếp 100 lần/phút làm sập tổng đài mà đợi 2 phút, 4 phút, 8 phút (cộng thêm vài giây ngẫu nhiên) rồi mới gọi lại.',
      mapping: [
        { realLife: 'Túi chống nước giữ thư chờ hết bão mới giao', techConcept: 'Local Outbox Queue (SQLite/IndexedDB)', meaning: 'Lưu bền vững tin nhắn/hành động chưa gửi được ngay trên máy người dùng.' },
        { realLife: 'Con dấu mã duy nhất `#7F9A` trên phong bì', techConcept: '`client_msg_id` (Idempotency Key)', meaning: 'Đảm bảo gửi lại 2 hay 10 lần cũng chỉ tạo ra đúng 1 bản ghi trên Server.' },
        { realLife: 'Đợi 1s → 2s → 4s + lệch ngẫu nhiên trước khi gọi lại', techConcept: 'Exponential Backoff + Full Jitter', meaning: 'Tiết kiệm pin điện thoại và ngăn bão kết nối làm sập Server khi cả đám đông có sóng lại.' },
        { realLife: 'Đánh số thứ tự chuẩn theo sổ của người nhận', techConcept: 'Server Sequence ID (`seq`) + Delta Sync', meaning: 'Không tin đồng hồ điện thoại (hay bị chỉnh sai giờ); đồng bộ bù đúng thứ tự từ mốc cuối cùng.' },
      ],
    },
    sections: [
      {
        heading: 'Cấu trúc thuật toán Exponential Backoff + Full Jitter',
        paragraphs: [
          'Nếu 100.000 điện thoại bị rớt kết nối cùng lúc (ví dụ mất điện trạm mạng hoặc Server vừa restart), và tất cả đều chờ đúng `1s → 2s → 4s` không có Jitter, chúng vẫn sẽ **tấn công đồng bộ theo từng đợt sóng (synchronized spikes)**! Thêm **Full Jitter** (ngẫu nhiên đều từ `0` đến trần `min(cap, base × 2ⁿ)`) sẽ dàn phẳng hoàn toàn lưu lượng:',
        ],
        code: {
          language: 'typescript',
          caption: 'Hàm tính thời gian chờ Reconnect chuẩn AWS Architecture (Full Jitter)',
          content: `function getReconnectDelayMs(attempt: number, baseMs = 1000, maxCapMs = 30000): number {
  const exponential = Math.min(maxCapMs, baseMs * Math.pow(2, attempt));
  // Full Jitter: dàn đều ngẫu nhiên từ 0 đến exponential để tránh Thundering Herd
  return Math.floor(Math.random() * exponential);
}

// Ví dụ các lần thử:
// attempt 0 -> ngẫu nhiên trong [0 .. 1.000 ms]
// attempt 1 -> ngẫu nhiên trong [0 .. 2.000 ms]
// attempt 2 -> ngẫu nhiên trong [0 .. 4.000 ms]
// attempt 5 -> ngẫu nhiên trong [0 .. 30.000 ms] (chạm trần 30s)`,
        },
      },
      {
        heading: 'Vấn đề thứ tự tin nhắn & Đồng hồ bị lệch (Clock Skew)',
        paragraphs: [
          'Tuyệt đối không sắp xếp lịch sử chat hoặc giao dịch theo `Date.now()` lấy từ máy Client, bởi người dùng có thể chỉnh sai đồng hồ điện thoại chậm hơn 5 phút hoặc lệch múi giờ:',
        ],
        table: {
          headers: ['Kỹ thuật', 'Vấn đề cần giải quyết', 'Cách triển khai chuẩn'],
          rows: [
            ['`client_msg_id` (UUID v4/v7)', 'Chống gửi trùng khi Retry do rớt ACK', 'Client sinh trước khi gửi; DB đặt `UNIQUE(sender_id, client_msg_id)`'],
            ['`server_seq` (Số thứ tự tăng dần)', 'Giữ đúng thứ tự hội thoại giữa nhiều thiết bị', 'Server cấp `seq` tăng dần cho từng phòng chat (hoặc Snowflake ID) khi lưu DB'],
            ['Delta Sync (`after_seq`)', 'Đồng bộ tin bị lỡ khi vào thang máy 5 phút', 'Ngay khi reconnect thành công, gọi `GET /sync?after_seq=<last_seq>` thay vì tải lại toàn bộ'],
            ['QUIC / HTTP/3 Connection Migration', 'Chuyển Wi-Fi ↔ 4G làm đứt kết nối TCP', 'QUIC định danh kết nối bằng Connection ID thay vì 4-tuple IP:Port nên **không đứt phiên khi đổi IP**!'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Zombie Connection khi điện thoại chuyển từ Wi-Fi sang 4G (Network Handover)',
        scenario: 'Bạn vừa bước ra khỏi cửa quán cà phê, điện thoại chuyển sang 4G. Trên tầng ứng dụng, kết nối TCP cũ không hề nhận được gói RST/FIN từ router Wi-Fi cũ.',
        impact: 'Ứng dụng vẫn nghĩ WebSocket đang `OPEN`, người dùng bấm gửi tin nhưng xoay mãi 60 giây cho tới khi TCP timeout mới phát hiện mạng đã đổi!',
        mitigation: 'Lắng nghe sự kiện đổi mạng của hệ điều hành (`NWPathMonitor` trên iOS, `ConnectivityManager` trên Android, `online/offline` trên Web) để **chủ động đóng socket cũ và mở kết nối mới ngay lập tức** (hoặc chạy ứng dụng trên QUIC/HTTP/3).',
      },
      {
        title: 'Gửi nhầm thứ tự trong Outbox (Head-of-Line trong hàng đợi cục bộ)',
        scenario: 'Người dùng mất sóng và gửi liên tiếp 2 tin: (1) gửi 1 bức ảnh nặng 15 MB, (2) nhắn chữ *"Em gửi ảnh hợp đồng đây ạ"*.',
        impact: 'Nếu Outbox gửi tuần tự cứng nhắc 1 làn (FIFO duy nhất), bức ảnh 15 MB bị kẹt mạng yếu sẽ chặn luôn mọi tin nhắn chữ phía sau!',
        mitigation: 'Tách thành **2 hàng đợi riêng**: làn ưu tiên cao cho tin nhắn chữ nhẹ (gửi tuần tự theo phòng) và làn nền (background upload) cho ảnh/video có hỗ trợ tải tiếp phần dở dang (Resumable Upload / TUS).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Hiển thị trạng thái gửi tin nhắn trên App Mobile',
        junior: 'Khóa cứng nút Gửi và xoay vòng Loading toàn màn hình chờ Server trả `200 OK` rồi mới hiện tin nhắn lên khung chat.',
        senior: 'Dùng **Optimistic UI + Outbox Queue**: hiện ngay tin nhắn với trạng thái `Sending`, đẩy nền có retry bằng `client_msg_id`, chuyển sang `Sent (✓)` khi nhận ACK hoặc hiện nút "Thử lại" nếu lỗi vĩnh viễn.',
      },
      {
        topic: 'Xử lý sự kiện mất mạng hàng loạt (ví dụ Server bảo trì 30 giây)',
        junior: 'Code `setInterval(reconnect, 1000)` cố định mỗi 1 giây.',
        senior: 'Áp dụng **Exponential Backoff + Full Jitter**, đặt trần `maxCap = 30s`, đồng thời reset biến đếm `attempt = 0` ngay khi nhận tín hiệu kết nối ổn định trở lại.',
      },
    ],
    myths: [
      {
        myth: 'Thuộc tính `navigator.onLine === true` trên trình duyệt chứng tỏ thiết bị đang có Internet ổn định.',
        truth:
          'Sai! `navigator.onLine` chỉ báo thiết bị **đang kết nối vào một bộ định tuyến Wi-Fi/mạng LAN** (kể cả khi router đó bị đứt cáp quang hoặc đang kẹt trang đăng nhập Wi-Fi sân bay!). Cách duy nhất biết thực sự có mạng tới Server là thực hiện request/heartbeat có timeout ngắn.',
      },
    ],
    references: [
      { label: 'AWS Architecture Blog — Exponential Backoff And Jitter', url: 'https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/' },
      { label: 'RFC 9000 — QUIC Connection Migration (giữ kết nối khi đổi IP)', url: 'https://datatracker.ietf.org/doc/html/rfc9000#section-9' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo / WhatsApp / Grab',
      tag: 'Mobile Reliability',
      title: 'Tại sao bạn nhắn tin Zalo dưới hầm gửi xe mất sóng, lên mặt đất tin vẫn tự bay đi không bị gửi đúp?',
      story:
        'Ngay khi bạn bấm nút Gửi dưới hầm, Zalo ghi tin nhắn vào cơ sở dữ liệu SQLite cục bộ kèm một mã định danh `cliMsgId` duy nhất và hiện biểu tượng đồng hồ. Vừa lên khỏi dốc hầm, hệ điều hành báo mạng 4G sẵn sàng → Zalo nối lại kênh socket, xả lần lượt các tin trong Outbox và đồng bộ bù (Delta Sync) mọi tin bạn bè đã nhắn trong lúc bạn ở dưới hầm. Nếu có gói tin gửi 2 lần do sóng lúc lên dốc chập chờn, Server Zalo đối chiếu `cliMsgId` và tự loại bỏ bản trùng lập tức.',
      takeaway: 'Trải nghiệm "mượt như không hề mất mạng" không đến từ sóng 4G mạnh, mà đến từ thiết kế **Outbox + Idempotency + Delta Sync**.',
    },
  ],
  lab: {
    summary: 'Thực hành mô phỏng mạng di động chập chờn (Offline / Slow 3G) ngay trong Chrome DevTools để quan sát cách ứng dụng web lớn (như Messenger/Zalo Web) giữ tin nhắn không mất và retry theo Backoff.',
    tools: ['Chrome DevTools (Network Throttling)', 'Node.js / Console'],
    steps: [
      {
        title: 'Mô phỏng bước vào thang máy bằng Chrome DevTools',
        instruction: 'Mở Chrome DevTools → tab **Network** → đổi mục `No throttling` thành **Offline**. Sau đó thử gửi một tin nhắn trên ứng dụng chat bất kỳ (Zalo Web / Slack / Discord), quan sát trạng thái tin nhắn chuyển sang mờ/đồng hồ (Outbox) thay vì biến mất.',
      },
      {
        title: 'Quan sát Exponential Backoff khi bật mạng lại',
        instruction: 'Chuyển Throttling sang **Slow 3G** rồi trở lại **No throttling**. Hoặc chạy nhanh đoạn script Node.js sau để kiểm chứng phân bố độ trễ Full Jitter qua 10 lần retry:',
        command: 'node -e "for(let i=0;i<8;i++){const cap=Math.min(30000,1000*2**i);console.log(\`Retry #\${i}: max=\${cap}ms, jitter=\${Math.floor(Math.random()*cap)}ms\`)}"',
        expectedOutput: 'Retry #0: max=1000ms, jitter=412ms\\nRetry #1: max=2000ms, jitter=1650ms\\n... (tăng dần tới trần 30000ms)',
      },
    ],
    reflectionQuestions: [
      'Tại sao nếu chỉ dùng Exponential Backoff mà quên thêm Jitter thì Server vẫn có nguy cơ bị quá tải khi hàng trăm nghìn người dùng rớt mạng cùng lúc?',
      'Chuyện gì sẽ xảy ra nếu Client tự sinh `client_msg_id` mới mỗi lần Retry thay vì giữ nguyên ID cũ?',
    ],
  },
  quiz: [
    {
      id: 'm5-05-q1',
      kind: 'single',
      prompt: 'Mục đích cốt lõi của trường `client_msg_id` (Idempotency Key) khi gửi tin nhắn hoặc tạo đơn hàng trên mạng di động là gì?',
      options: [
        'Mã hóa tin nhắn thay cho HTTPS',
        'Giúp Server nhận diện và loại bỏ các bản sao bị gửi lặp lại khi Client retry do rớt gói phản hồi ACK',
        'Sắp xếp tin nhắn theo múi giờ điện thoại',
        'Tăng tốc độ đường truyền 4G',
      ],
      correctIndex: 1,
      explanation: 'Khi gói ACK bị rớt, Client bắt buộc phải retry; `client_msg_id` giữ nguyên giữa các lần retry giúp Server khử trùng (deduplicate) chính xác 100%.',
    },
    {
      id: 'm5-05-q2',
      kind: 'incident',
      context: 'Một ứng dụng đặt đồ ăn gặp sự cố rớt cụm Load Balancer trong 20 giây khiến 80.000 app di động mất kết nối đồng loạt. Code mobile đặt thời gian retry cố định `2 giây` không có backoff hay jitter. Sau khi kỹ sư khởi động lại Load Balancer, hệ thống lập tức sập lại ngay sau 3 giây!',
      prompt: 'Hiện tượng này gọi là gì và cách phòng chống triệt để phía Client là gì?',
      options: [
        'Lỗi DNS Cache Poisoning → cần đổi tên miền',
        'Hiện tượng **Thundering Herd (Bão tái kết nối)** → áp dụng **Exponential Backoff kèm Random Jitter** để giãn đều các đợt thử lại',
        'Lỗi bộ nhớ trình duyệt → xóa localStorage',
        'Lỗi SSL hết hạn → cấp lại chứng chỉ',
      ],
      correctIndex: 1,
      explanation: '80.000 máy cùng đánh vào Server mỗi 2 giây tạo ra cơn bão tái kết nối đánh gục hệ thống vừa hồi phục; Exponential Backoff + Jitter giải quyết triệt để vấn đề này.',
    },
    {
      id: 'm5-05-q3',
      kind: 'single',
      prompt: 'Vì sao KHÔNG NÊN dùng thời gian `Date.now()` của điện thoại người dùng làm căn cứ duy nhất để sắp xếp thứ tự tin nhắn trong phòng chat?',
      options: [
        'Vì hàm `Date.now()` chạy rất chậm',
        'Vì đồng hồ trên từng điện thoại có thể bị chỉnh sai hoặc lệch (Clock Skew), gây đảo lộn thứ tự hội thoại → nên dùng số thứ tự do Server cấp (`server_seq`)',
        'Vì điện thoại không hỗ trợ múi giờ Việt Nam',
        'Vì JSON không chứa được số nguyên',
      ],
      correctIndex: 1,
      explanation: 'Mọi thiết bị đầu cuối đều không tin cậy về đồng hồ; Server là nguồn chân lý duy nhất để ấn định thứ tự `seq` thống nhất cho mọi thành viên.',
    },
    {
      id: 'm5-05-q4',
      kind: 'single',
      prompt: 'Giao thức vận chuyển hiện đại nào cho phép giữ nguyên kết nối đang mở ngay cả khi điện thoại chuyển từ Wi-Fi sang 4G (thay đổi địa chỉ IP)?',
      options: [
        'TCP thuần',
        'HTTP/1.0',
        'QUIC (nền tảng của HTTP/3) nhờ định danh kết nối bằng Connection ID thay vì cặp IP:Port',
        'FTP',
      ],
      correctIndex: 2,
      explanation: 'Tính năng Connection Migration của QUIC/HTTP/3 dùng Connection ID độc lập với IP nên không bị đứt kết nối khi chuyển đổi Wi-Fi ↔ 4G.',
    },
    {
      id: 'm5-05-q5',
      kind: 'single',
      prompt: 'Kỹ thuật nào giúp người dùng bấm gửi tin nhắn hoặc thả tim ngay trong thang máy mất sóng mà giao diện vẫn phản hồi tức thì và tự gửi lên khi có sóng lại?',
      options: [
        'Tắt hoàn toàn nút bấm khi không có Wi-Fi',
        'Kết hợp **Optimistic UI** (hiển thị ngay) với **Local Outbox Queue** (lưu bền vững cục bộ rồi đồng bộ nền)',
        'Chuyển hết sang Short Polling 0.1 giây',
        'Bắt người dùng tải lại trang liên tục',
      ],
      correctIndex: 1,
      explanation: 'Optimistic UI mang lại cảm giác 0 ms trễ, còn Outbox Queue (SQLite/IndexedDB) đảm bảo dữ liệu không mất dù tắt app và tự gửi ngay khi mạng hồi phục.',
    },
  ],
  interview: [
    {
      question: 'Trong một ứng dụng tài xế Grab cập nhật vị trí GPS liên tục ngoài đường 4G chập chờn, khi mất sóng 2 phút rồi có lại, bạn có nên dùng Outbox Queue gửi lại toàn bộ 120 tọa độ cũ không?',
      answer:
        'Tùy loại dữ liệu! Với **tin nhắn chat hoặc lệnh nhận đơn/thu tiền**, mọi bản ghi đều quan trọng nên BẮT BUỘC lưu Outbox và gửi đủ không sót. Nhưng với **tọa độ GPS hiển thị bản đồ real-time**, tọa độ của 2 phút trước đã lỗi thời cho việc định vị trực tiếp → ta chỉ cần đẩy **tọa độ mới nhất ngay lập tức** để cập nhật bản đồ, còn chuỗi 120 điểm cũ có thể nén thành 1 gói batch nhỏ gửi sau (nếu cần vẽ lại lộ trình/tính cước quãng đường).',
    },
  ],
  deliverable: {
    title: 'Thiết kế đặc tả gửi tin nhắn chống mất & chống trùng cho App giao hàng',
    brief: `Tài xế giao hàng thường xác nhận "Đã giao thành công + chụp ảnh" tại các tầng hầm chung cư sóng cực yếu. Hãy thiết kế luồng đồng bộ phía Mobile & Backend gồm:
1) Cấu trúc bảng Outbox cục bộ trên điện thoại
2) API Backend đảm bảo Idempotency (gửi 5 lần vẫn chỉ cập nhật đơn 1 lần)
3) Cách xử lý khi mất mạng nửa chừng lúc đang upload ảnh xác nhận 4 MB.`,
    rubric: [
      '35% Bảng Outbox có đủ `idempotency_key` (`client_action_id`), `payload`, `status` (`PENDING`/`SYNCING`/`DONE`/`FAILED`), `retry_count`, `next_retry_at`',
      '35% Backend lưu `UNIQUE(idempotency_key)` trong DB hoặc Redis lock, trả về đúng kết quả lần đầu nếu nhận yêu cầu trùng lặp',
      '30% Tách luồng upload ảnh (nén ảnh xuống ~300 KB + Resumable Upload) khỏi luồng cập nhật trạng thái hoặc dùng Exponential Backoff + Jitter',
    ],
    sampleSolution: `- **1) Outbox SQLite trên máy tài xế:** \`outbox_actions(client_action_id PK, order_id, type, payload_json, photo_local_path, status, retry_count, next_retry_at)\`. Ngay khi tài xế bấm "Đã giao", ghi ngay vào SQLite và báo thành công cục bộ.\n- **2) Backend Idempotency:** Endpoint \`POST /api/orders/:id/deliver\` bắt buộc nhận header \`Idempotency-Key: <client_action_id>\`. Backend mở transaction DB chèn khóa này vào bảng \`processed_keys\` (có \`UNIQUE\` constraint); nếu trùng khóa thì trả lại ngay response \`200 OK\` đã lưu thay vì trừ kho/gửi SMS cho khách lần thứ 2.\n- **3) Ảnh xác nhận & Retry:** Nén ảnh ngay trên thiết bị xuống ≤ 300 KB (WebP/JPEG), upload bằng **Resumable Upload (chunked)** để đứt sóng không phải tải lại từ đầu; vòng lặp đồng bộ chạy nền dùng **Exponential Backoff + Full Jitter** và kích hoạt ngay khi OS báo có mạng trở lại.`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Nếu một lỗi ở Backend (lỗi 400 Bad Request do sai dữ liệu) xảy ra với một bản ghi trong Outbox, nhưng App Mobile lại cứ retry mãi bằng Exponential Backoff, hậu quả là gì?',
      expectedPoints: 'Tạo ra vòng lặp retry vô ích (Poison Pill) làm tắc nghẽn Outbox và đốt tài nguyên Server! Phải phân loại rõ: chỉ retry với **lỗi tạm thời** (mất mạng, timeout, `429`, `502/503/504`); tuyệt đối **KHÔNG retry** với lỗi nghiệp vụ/dữ liệu vĩnh viễn (`400`, `401`, `403`, `422`) mà đánh dấu `FAILED` và báo người dùng xử lý.',
    },
    {
      role: 'Tech Lead',
      question: 'Tại sao nhiều ứng dụng chat hiện đại lại dùng UUID v7 hoặc ULID thay vì UUID v4 ngẫu nhiên hoàn toàn cho `client_msg_id`?',
      expectedPoints: 'UUID v4 hoàn toàn ngẫu nhiên nên khi đánh chỉ mục (B-Tree Index) trong Database dễ gây phân mảnh trang đĩa (page split) và giảm tốc độ ghi. UUID v7 / ULID nhúng **timestamp ở các bit đầu** nên tăng dần gần như tuần tự, tối ưu hiệu năng ghi B-Tree trong DB rất tốt (tuy nhiên vẫn nên dùng `server_seq` để chốt thứ tự hiển thị chuẩn xác).',
    },
  ],
};

import type { Lesson } from '../../types';

export const m5_05_mobile_flaky: Lesson = {
  slug: 'm5-05-mobile-flaky',
  module: 5,
  order: 5,
  code: '5.5',
  title: 'Mạng di động & kết nối không ổn định',
  subtitle: 'Thiết kế ứng dụng sống sót qua thang máy, hầm gửi xe và cú chuyển Wi-Fi → 4G nhờ Hàng đợi Offline (Outbox), chống trùng tin (`client_msg_id`), giữ thứ tự và Exponential Backoff.',
  minutes: 20,
  level: 'intermediate',
  simulator: 'retry-idempotency',
  practicalGoal: {
    goal: 'Sau bài học này, bạn đủ khả năng thiết kế và sửa lỗi luồng gửi dữ liệu cho app di động/web trên mạng 4G chập chờn — đảm bảo không bao giờ mất tin nhắn, không gửi trùng đơn hàng/chuyển khoản và không tự tạo bão DDoS đánh sập Server khi mạng hồi phục.',
    applications: [
      {
        situation: 'Khách hàng phản ánh bấm thanh toán hoặc gửi đơn đặt đồ ăn dưới hầm chung cư sóng yếu bị trừ tiền 2 lần hoặc tạo 2 đơn giống hệt nhau',
        howYouUseIt: 'Sinh client_action_id (Idempotency Key) ngay lúc người dùng bấm nút, lưu vào Outbox cục bộ và ép Backend đặt ràng buộc UNIQUE để mọi lần retry đều trả lại đúng 1 kết quả duy nhất.',
      },
      {
        situation: 'Ứng dụng chat hoặc giao hàng treo xoay vòng 45 giây không báo lỗi mỗi khi người dùng rời quán cà phê chuyển từ Wi-Fi sang 4G',
        howYouUseIt: 'Bắt sự kiện đổi giao diện mạng của OS (NWPathMonitor / ConnectivityManager) kết hợp Heartbeat ngắn để đóng ngay Zombie TCP Socket cũ và nối lại tức thì.',
      },
      {
        situation: 'Hệ thống vừa khởi động lại sau 30 giây sự cố thì bị chính 100.000 app di động của mình đánh sập lại ngay lập tức',
        howYouUseIt: 'Thay thế vòng lặp retry cố định bằng thuật toán Exponential Backoff + Full Jitter để dàn phẳng lưu lượng tái kết nối an toàn.',
      },
    ],
    usedBy: ['Mobile Engineer (iOS/Android)', 'Frontend Developer', 'Backend Developer', 'SRE / Vận hành'],
  },
  outcomes: [
    'Giải thích rõ vì sao mạng di động (thang máy, chuyển trạm BTS, Wi-Fi ↔ 4G) gây kết nối ma (Half-Open TCP), mất gói và gửi lặp dữ liệu',
    'Thiết kế mô hình Offline-First với Local Outbox Queue (SQLite/IndexedDB) + Optimistic UI để ứng dụng mượt 0 ms kể cả khi mất sóng',
    'Áp dụng `client_msg_id` (Idempotency Key) và ràng buộc `UNIQUE` phía Backend để đạt trải nghiệm Exactly-Once trên mạng không tin cậy',
    'Triển khai chuẩn Exponential Backoff + Full Jitter, sắp xếp theo `server_seq`, đồng bộ bù Delta Sync và nhận diện lợi thế của QUIC Connection Migration',
  ],
  nodes: [
    { id: 'phone', kind: 'phone', label: 'App Di Động', sublabel: 'UI & Retry Engine', x: 130, y: 210 },
    { id: 'outbox', kind: 'db', label: 'SQLite Outbox', sublabel: 'Hàng đợi trên máy', x: 130, y: 365 },
    { id: 'isp', kind: 'isp', label: 'Mạng 4G / Wi-Fi', sublabel: 'Thang máy / Đổi IP', x: 375, y: 210 },
    { id: 'server', kind: 'server', label: 'Chat / Order API', sublabel: 'Dedup & Sequence', x: 635, y: 210 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'UNIQUE(client_msg_id)', x: 870, y: 210 },
  ],
  edges: [
    { from: 'phone', to: 'outbox', label: 'Lưu bền vững' },
    { from: 'phone', to: 'isp', label: 'Sóng chập chờn', dashed: true },
    { from: 'isp', to: 'server', label: 'TLS / WSS' },
    { from: 'server', to: 'db', label: 'Insert & Seq#' },
  ],
  steps: [
    {
      title: 'Tình huống đời thật: Bạn vừa bấm gửi tin nhắn thì bước vào thang máy!',
      shortTitle: 'Vào thang máy',
      phase: 'problem',
      body: 'Trên cáp quang văn phòng mạng hiếm khi rớt, nhưng trên điện thoại người dùng liên tục vào thang máy, xuống hầm gửi xe hoặc chạy xe qua vùng lõm sóng 4G. Nếu ứng dụng chỉ gọi thẳng API mà không có lớp đệm cục bộ, tin nhắn hoặc đơn hàng vừa bấm sẽ **bốc hơi sạch** kèm thông báo lỗi đỏ chói!',
      visibleNodes: ['phone', 'isp', 'server'],
      highlight: ['isp'],
      packets: [
        { from: 'phone', to: 'isp', type: 'request', label: 'Gửi: "Anh tới sảnh rồi"' },
        { from: 'isp', to: 'server', type: 'lost', label: 'Mất sóng thang máy!' },
      ],
      metrics: { 'Tỷ lệ traffic mobile VN': '≈ 75%', 'Nếu thiếu Outbox': 'Mất trắng dữ liệu' },
    },
    {
      title: 'Cạm bẫy ẩn: Kết nối TCP "chết ngầm" (Half-Open / Zombie Connection)',
      shortTitle: 'Kết nối ma',
      phase: 'problem',
      body: 'Tệ hơn cả mất mạng rõ ràng là trạng thái **kết nối ma**: khi vào thang máy đột ngột, không có gói TCP `FIN` hay `RST` nào kịp gửi tới điện thoại. App vẫn tưởng WebSocket đang `OPEN`, `navigator.onLine` vẫn báo `true`, nên nút gửi cứ xoay vòng 30–60 giây chờ TCP timeout mới biết mạng đã đứt!',
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng tin tuyệt đối navigator.onLine === true',
          text: 'Cờ này chỉ báo máy đang gắn vào một bộ phát Wi-Fi/mạng — kể cả khi modem mất cáp quang hoặc đang kẹt trang đăng nhập Wi-Fi sân bay!',
        },
      ],
      visibleNodes: ['phone', 'isp', 'server'],
      highlight: ['phone', 'isp'],
      packets: [
        { from: 'phone', to: 'isp', type: 'error', label: 'App tưởng vẫn OPEN → Treo 60s!' },
      ],
      metrics: { 'Trạng thái Socket': 'Half-open (Zombie)', 'Cách phát hiện': 'Heartbeat Ping/Pong + OS Event' },
    },
    {
      title: 'Giải pháp 1: Lưu vào Hàng đợi Offline (Outbox) & hiện ngay Optimistic UI',
      shortTitle: 'Outbox SQLite',
      phase: 'solution',
      body: 'Trước khi chạm tới mạng, App sinh một mã duy nhất toàn cục **`client_msg_id = uuid_7f9a`** (giữ nguyên suốt vòng đời tin), ghi ngay vào cơ sở dữ liệu cục bộ (**SQLite** trên mobile hoặc **IndexedDB** trên web) với trạng thái `PENDING`, rồi hiển thị tức thì lên khung chat kèm biểu tượng đồng hồ (`Đang gửi...`).',
      callouts: [
        {
          kind: 'good',
          title: 'Cảm giác 0 ms trễ — Tắt hẳn app mở lại tin vẫn không mất',
          text: 'Nhờ lưu xuống ổ đĩa cục bộ trước khi gọi mạng, người dùng có thể nhắn liền 5 tin dưới hầm gửi xe rồi cất máy vào túi.',
        },
      ],
      visibleNodes: ['phone', 'outbox', 'isp', 'server'],
      highlight: ['phone', 'outbox'],
      packets: [
        { from: 'phone', to: 'outbox', type: 'request', label: 'INSERT Outbox (uuid_7f9a, PENDING)' },
        { from: 'outbox', to: 'phone', type: 'response', label: 'Hiện ngay lên UI (0 ms)' },
      ],
      metrics: { 'Độ trễ UI': '0 ms (Optimistic)', 'Bền vững dữ liệu': '100% trên ổ đĩa cục bộ' },
    },
    {
      title: 'Giải pháp 2: Thử kết nối lại thông minh bằng Exponential Backoff + Full Jitter',
      shortTitle: 'Backoff+Jitter',
      phase: 'solution',
      body: 'Khi đang mất sóng, App tuyệt đối không gọi `reconnect` dồn dập mỗi 1 giây — vừa đốt sạch pin điện thoại vừa tạo ra **bão Thundering Herd** đánh sập Server nếu 100.000 máy cùng mất mạng rồi nối lại đồng loạt. Thay vào đó, App giãn thời gian chờ theo hàm mũ (`1s → 2s → 4s → 8s → trần 30s`) cộng thêm độ lệch ngẫu nhiên (**Full Jitter**).',
      visibleNodes: ['phone', 'outbox', 'isp', 'server'],
      highlight: ['phone', 'isp'],
      packets: [
        { from: 'phone', to: 'isp', type: 'syn', label: 'Retry ngẫu nhiên: 0.7s → 1.9s → 3.4s...' },
        { from: 'isp', to: 'server', type: 'syn', label: 'Ra khỏi thang máy: Nối lại thành công!' },
      ],
      metrics: { 'Công thức chờ': 'random(0, min(30s, 1s × 2ⁿ))', 'Chống sập Server': 'Full Jitter dàn phẳng tải' },
    },
    {
      title: 'Giải pháp 3: Vượt cú chuyển Wi-Fi ↔ 4G (Network Handover & QUIC)',
      shortTitle: 'Đổi Wi-Fi→4G',
      phase: 'setup',
      body: 'Mỗi khi bạn rời quán cà phê chuyển từ Wi-Fi sang 4G, điện thoại đổi sang địa chỉ IP mới hoàn toàn. Kết nối TCP truyền thống định danh bằng 4 thông số `(IP nguồn, Port nguồn, IP đích, Port đích)` nên **chắc chắn bị đứt**. App cần lắng nghe sự kiện đổi mạng của OS để chủ động mở socket mới ngay — hoặc dùng **QUIC / HTTP/3** vốn định danh bằng `Connection ID` nên đổi IP mà không đứt phiên!',
      callouts: [
        {
          kind: 'changed',
          title: 'QUIC Connection Migration giải bài toán đổi mạng ngay ở tầng vận chuyển',
          text: 'YouTube, Zalo và Grab đang dịch chuyển dần sang QUIC/HTTP/3 để cú chuyển Wi-Fi → 4G diễn ra êm ái gần như không khựng.',
        },
      ],
      visibleNodes: ['phone', 'outbox', 'isp', 'server'],
      highlight: ['isp', 'server'],
      packets: [
        { from: 'phone', to: 'isp', type: 'event', label: 'OS báo: Đổi sang 4G Viettel!' },
        { from: 'isp', to: 'server', type: 'syn', label: 'Đóng socket cũ → Mở kênh mới ngay' },
      ],
      metrics: { 'TCP khi đổi IP': 'Đứt hoàn toàn', 'QUIC khi đổi IP': 'Giữ nguyên phiên (Conn ID)' },
    },
    {
      title: 'Cạm bẫy kinh điển: Server ĐÃ lưu dữ liệu, nhưng gói ACK bị rớt trên đường về!',
      shortTitle: 'Rớt gói ACK',
      phase: 'problem',
      body: 'Khi vừa ra khỏi thang máy, App xả tin `uuid_7f9a` từ Outbox lên Server. Server đã ghi vào Database thành công (`seq #501`), nhưng đúng mili-giây Server trả `ACK` về thì sóng lại chớp mất! App không nhận được `ACK` nên tưởng gửi thất bại và **tự động retry lần 2**. Nếu Server không chống trùng, người nhận sẽ nhận 2 tin giống hệt nhau — hoặc tệ hơn là bị trừ tiền 2 lần!',
      callouts: [
        {
          kind: 'key',
          title: 'Công thức vàng: At-least-once Delivery + Deduplication = Exactly-once hiệu quả',
          text: 'Trên mạng di động, việc gửi trùng khi retry là KHÔNG THỂ TRÁNH KHỎI; ta biến việc gửi trùng thành vô hại bằng `client_msg_id` bất biến!',
        },
      ],
      visibleNodes: ['phone', 'outbox', 'isp', 'server', 'db'],
      highlight: ['isp', 'server'],
      packets: [
        { from: 'phone', to: 'server', type: 'request', label: 'Lần 1: uuid_7f9a' },
        { from: 'server', to: 'db', type: 'event', label: 'INSERT thành công (seq #501)' },
        { from: 'server', to: 'isp', type: 'lost', label: 'Gói ACK bị rớt mất!' },
        { from: 'phone', to: 'server', type: 'request', label: 'Lần 2 (Retry): vẫn giữ uuid_7f9a!' },
      ],
      metrics: { 'Nếu thiếu Dedup': 'Trùng tin / Trùng đơn hàng', 'Chìa khóa': 'Giữ nguyên ID cũ khi Retry' },
    },
    {
      title: 'Giải pháp 4: Khử trùng 100% bằng `UNIQUE(client_msg_id)` phía Database',
      shortTitle: 'Chống trùng',
      phase: 'solution',
      body: 'Khi nhận bản tin Retry mang cùng mã `uuid_7f9a`, Server kiểm tra ràng buộc `UNIQUE(sender_id, client_msg_id)` trong Database. Thấy bản ghi đã tồn tại, Server **không chèn thêm dòng mới**, không gửi thông báo lần 2 mà lập tức trả lại đúng gói `ACK (seq #501)` cũ. App nhận ACK xong mới xóa tin khỏi Outbox và hiện dấu tích `Đã gửi`!',
      visibleNodes: ['phone', 'outbox', 'isp', 'server', 'db'],
      highlight: ['db', 'server', 'outbox'],
      packets: [
        { from: 'server', to: 'db', type: 'request', label: 'Check UNIQUE(uuid_7f9a) → Đã có!' },
        { from: 'server', to: 'phone', type: 'response', label: 'Trả lại ACK { id: uuid_7f9a, seq: 501 }' },
        { from: 'phone', to: 'outbox', type: 'event', label: 'Đánh dấu DONE (✓✓)' },
      ],
      metrics: { 'Bản ghi trùng': '0 tuyệt đối', 'Tính chất API': 'Idempotent (Lũy đẳng)' },
    },
    {
      title: 'Giải pháp 5: Chốt thứ tự chuẩn bằng `server_seq` & Đồng bộ bù Delta Sync',
      shortTitle: 'Thứ tự & Sync',
      phase: 'solution',
      body: 'Tuyệt đối không sắp xếp lịch sử chat theo đồng hồ điện thoại (`Date.now()`) vì người dùng có thể chỉnh sai giờ máy! Thay vào đó, Server ấn định số thứ tự tăng dần **`server_seq`** cho từng phòng. Sau khi ra khỏi thang máy, App chỉ cần gọi 1 lệnh **Delta Sync** (`GET /sync?after_seq=501`) để tải bù đúng những tin bỏ lỡ lúc mất sóng.',
      visibleNodes: ['phone', 'isp', 'server', 'db'],
      highlight: ['server', 'phone'],
      packets: [
        { from: 'phone', to: 'server', type: 'request', label: 'Delta Sync: GET /sync?after_seq=501' },
        { from: 'server', to: 'phone', type: 'response', label: 'Trả đúng #502, #503 theo thứ tự chuẩn' },
      ],
      metrics: { 'Nguồn thứ tự': 'Server Sequence #', 'Băng thông Sync': 'Chỉ tải phần bị lỡ (Delta)' },
    },
    {
      title: 'Tóm tắt: Kiến trúc "Offline-First" chuẩn mực cho mọi App di động chuyên nghiệp',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Mạng di động mặc định là chập chờn và đứt gãy bất cứ lúc nào. Một ứng dụng đẳng cấp Zalo, WhatsApp hay Grab luôn đứng vững trên 4 trụ cột: (1) **Outbox Queue + Optimistic UI**, (2) **Exponential Backoff + Full Jitter**, (3) **`client_msg_id` Idempotency** chống trùng lặp, và (4) **`server_seq` + Delta Sync** đảm bảo không sót và đúng thứ tự.',
      visibleNodes: ['phone', 'outbox', 'isp', 'server', 'db'],
      packets: [
        { from: 'phone', to: 'outbox', type: 'event', label: '1. Lưu Outbox + UUID' },
        { from: 'phone', to: 'server', type: 'request', label: '2. Retry Backoff + Jitter' },
        { from: 'server', to: 'db', type: 'event', label: '3. Dedup + Server Seq#' },
      ],
      metrics: { 'Độ tin cậy': 'Không mất, không trùng, đúng thứ tự', 'Trải nghiệm': 'Mượt như luôn có Wi-Fi' },
    },
  ],
  theory: {
    intro:
      'Trên máy tính văn phòng cắm cáp quang, kết nối TCP có thể sống yên ổn cả ngày. Nhưng trên điện thoại di động — nơi hơn 75% lưu lượng Internet Việt Nam diễn ra — người dùng liên tục bước vào thang máy, xuống hầm gửi xe, di chuyển qua các trạm phát sóng BTS và chuyển đổi giữa Wi-Fi ↔ 4G/5G. Một ứng dụng chỉ chạy tốt trên Wi-Fi phòng lab sẽ vỡ vụn ngay khi ra đường.',
    beginnerAnalogy: {
      headline: 'Gửi dữ liệu qua mạng di động giống "Nhờ shipper giao thư quan trọng giữa trời bão lũ"!',
      story:
        '- **Outbox Queue (Túi chống nước):** Thay vì đứng ngoài mưa gào to rồi quên mất mình định nói gì, bạn viết thư bỏ vào túi chống nước có đánh số thứ tự (`SQLite Outbox`), đồng thời ghi sẵn vào sổ tay là *"Đang chờ shipper giao"* (Optimistic UI).\n- **Mã chống trùng (`client_msg_id`):** Trên phong bì bạn đóng con dấu mã đơn duy nhất `#7F9A`. Nhỡ shipper giao xong nhưng điện thoại hết pin không báo lại được, bạn nhờ shipper thứ 2 mang bản sao y hệt đóng dấu `#7F9A` tới. Người nhận thấy sổ mình đã ghi `#7F9A` liền mỉm cười bảo *"Nhận rồi nhé!"* — tuyệt đối không tính thành 2 đơn hàng!\n- **Exponential Backoff + Jitter:** Nếu tổng đài shipper đang quá tải vì bão, bạn không bấm gọi điên cuồng 100 lần mỗi phút làm cháy máy tổng đài, mà đợi tăng dần 1 phút, 2 phút, 4 phút (cộng thêm vài giây ngẫu nhiên) rồi mới gọi lại.\n- **Delta Sync:** Sau 10 phút đi trong vùng mất sóng, khi gọi lại được cho người nhà bạn chỉ hỏi *"Kể cho tôi nghe từ chuyện số 501 trở đi thôi"* thay vì bắt kể lại toàn bộ lịch sử từ năm ngoái!',
      mapping: [
        { realLife: 'Túi chống nước giữ thư chờ hết bão mới giao', techConcept: 'Local Outbox Queue (SQLite / IndexedDB)', meaning: 'Lưu bền vững tin nhắn và thao tác chưa gửi lên ổ đĩa cục bộ; tắt app mở lại không mất.' },
        { realLife: 'Con dấu mã duy nhất `#7F9A` đóng cố định trên phong bì', techConcept: '`client_msg_id` (Idempotency Key)', meaning: 'Giữ nguyên qua mọi lần Retry giúp Server khử trùng tuyệt đối bằng ràng buộc `UNIQUE`.' },
        { realLife: 'Chờ 1s → 2s → 4s + độ lệch ngẫu nhiên trước khi gọi lại', techConcept: 'Exponential Backoff + Full Jitter', meaning: 'Tiết kiệm pin điện thoại và ngăn bão Thundering Herd đánh sập Server khi mạng hồi phục.' },
        { realLife: 'Đánh số thứ tự chuẩn theo sổ cái của bưu cục trung tâm', techConcept: 'Server Sequence (`server_seq`)', meaning: 'Tránh loạn thứ tự do đồng hồ điện thoại các máy bị chỉnh sai giờ (Clock Skew).' },
        { realLife: 'Hỏi bù đúng các bức thư từ số 501 trở đi', techConcept: 'Delta Sync (`after_seq`)', meaning: 'Tải lại đúng phần dữ liệu bị lỡ trong thời gian offline, tiết kiệm 95% băng thông 4G.' },
      ],
    },
    sections: [
      {
        heading: '1. Bản chất tàn khốc của mạng di động: Half-Open TCP & Network Handover',
        paragraphs: [
          'Trong môi trường di động, sự cố mạng hiếm khi xảy ra một cách "lịch sự". Khi điện thoại bước vào thang máy kín sóng, không có gói TCP `FIN` hay `RST` nào được gửi về cả hai phía. Kết quả là cả Client lẫn Server đều rơi vào trạng thái **Half-Open Connection (Kết nối ma)**: socket vẫn báo đang mở, nhưng mọi gói tin gửi đi đều rơi vào hố đen cho tới khi cơ chế truyền lại của nhân hệ điều hành chạm ngưỡng timeout (thường mất 30–120 giây!).',
          'Một tình huống phổ biến khác là **Network Handover**: bạn bước ra khỏi cửa quán cà phê, điện thoại tự chuyển từ Wi-Fi sang 4G. Vì địa chỉ IP nguồn thay đổi đột ngột, kết nối TCP cũ (vốn bị trói chặt vào cặp 4-tuple `Client IP:Port ↔ Server IP:Port`) lập tức trở thành xác sống.',
          'Để xử lý nhanh trong vòng 1–2 giây, ứng dụng di động phải lắng nghe trực tiếp sự kiện đổi mạng từ hệ điều hành (`NWPathMonitor` trên iOS, `ConnectivityManager` trên Android) để đóng socket cũ ngay lập tức, đồng thời chạy Heartbeat Ping/Pong ngắn khi ứng dụng đang mở.',
        ],
      },
      {
        heading: '2. Mô hình Offline-First: Outbox Queue, Optimistic UI & Tách làn ưu tiên',
        paragraphs: [
          'Để ứng dụng mang lại cảm giác phản hồi tức thì 0 ms kể cả dưới hầm gửi xe, các kỹ sư di động áp dụng kiến trúc **Offline-First**.',
          'Mọi thao tác ghi của người dùng (gửi tin nhắn, xác nhận đã giao hàng, thả tim) đều không gọi mạng trực tiếp mà đi qua 2 bước tách biệt: (1) Ghi ngay bản ghi vào bảng **Outbox cục bộ** (SQLite/Room/CoreData trên mobile hoặc IndexedDB trên web) với một `client_msg_id` sinh sẵn và cập nhật giao diện tức thì (**Optimistic UI**); (2) Một tiến trình nền (**Sync Worker**) chịu trách nhiệm đọc Outbox và đẩy lên Server bất cứ khi nào có sóng.',
          'Một chi tiết kiến trúc tinh tế rất hay bị bỏ sót là **tách làn hàng đợi (Priority Lanes)**. Nếu người dùng đang ở khu vực sóng yếu và gửi 1 bức ảnh nặng 12 MB rồi nhắn ngay câu *"Em gửi hợp đồng ạ"*, việc dồn cả hai vào cùng 1 hàng đợi FIFO duy nhất sẽ khiến bức ảnh 12 MB bị tắc làm kẹt luôn toàn bộ tin nhắn chữ phía sau.',
          'Hệ thống chuẩn luôn tách riêng **làn Text/Control ưu tiên cao** và **làn Media nền** (có nén ảnh trước khi gửi và hỗ trợ **Resumable Upload** tải tiếp phần dở dang khi đứt sóng).',
        ],
      },
      {
        heading: '3. Thuật toán Exponential Backoff + Full Jitter chống bão Thundering Herd',
        paragraphs: [
          'Giả sử cụm Load Balancer của bạn gặp sự cố khởi động lại trong 20 giây khiến 100.000 ứng dụng di động cùng mất kết nối một lúc.',
          'Nếu mọi app đều đặt lịch thử lại cố định mỗi 2 giây — hoặc thậm chí dùng Exponential Backoff thuần (`1s → 2s → 4s → 8s`) nhưng **không có Jitter** — thì toàn bộ 100.000 máy sẽ hành quân đồng bộ, cùng đồng loạt nã 100.000 gói bắt tay TLS vào Server đúng giây thứ 1, giây thứ 3 và giây thứ 7! Các đợt sóng xung kích đồng bộ này gọi là **Thundering Herd (Bão đàn thú)** và đủ sức đánh sập lại hệ thống vừa hồi phục.',
          'Bằng cách thêm **Full Jitter** (lấy ngẫu nhiên đều trong khoảng từ `0` đến trần `min(maxCap, base × 2ⁿ)`), các yêu cầu tái kết nối được rải phẳng hoàn toàn theo thời gian, vừa bảo vệ CPU Server vừa tiết kiệm pin cho điện thoại khi nằm lâu trong vùng mất sóng:',
        ],
        code: {
          language: 'typescript',
          caption: 'Thuật toán Exponential Backoff + Full Jitter chuẩn AWS Architecture & phân loại lỗi Retry',
          content: `// Tính thời gian chờ trước lần thử lại thứ attempt (bắt đầu từ 0)
function getReconnectDelayMs(attempt: number, baseMs = 1000, maxCapMs = 30000): number {
  const exponential = Math.min(maxCapMs, baseMs * Math.pow(2, attempt));
  // Full Jitter: chọn ngẫu nhiên đều trong [0 .. exponential] để phá vỡ sự đồng bộ
  return Math.floor(Math.random() * exponential);
}

// PHÂN LOẠI LỖI: Tuyệt đối chỉ Retry lỗi tạm thời, KHÔNG Retry lỗi dữ liệu (Poison Pill)!
function isRetryableError(statusCode?: number): boolean {
  if (!statusCode) return true; // Mất mạng, DNS lỗi, TCP timeout -> Nên Retry
  return statusCode === 408 || statusCode === 429 || (statusCode >= 500 && statusCode <= 599);
}

// Ví dụ phân bố thời gian chờ:
// attempt 0 -> ngẫu nhiên trong [0 .. 1.000 ms]
// attempt 1 -> ngẫu nhiên trong [0 .. 2.000 ms]
// attempt 2 -> ngẫu nhiên trong [0 .. 4.000 ms]
// attempt 5 -> ngẫu nhiên trong [0 .. 30.000 ms] (chạm trần 30s)`,
        },
      },
      {
        heading: '4. Chống trùng, Giữ thứ tự, Delta Sync & Bước nhảy QUIC (HTTP/3)',
        paragraphs: [
          'Trong hệ thống phân tán qua mạng không tin cậy, bài toán "Hai vị tướng" (Two Generals Problem) chứng minh ta không thể đạt Exactly-Once ở tầng mạng — khi gói `ACK` bị rớt, Client bắt buộc phải gửi lại.',
          'Cách duy nhất để đạt **Exactly-Once hiệu quả** là kết hợp gửi ít nhất 1 lần (**At-Least-Once**) ở Client với **khử trùng Idempotent** ở Server dựa trên `client_msg_id` bất biến. Đồng thời, thứ tự tin nhắn bắt buộc phải do Server chốt bằng `server_seq` thay vì tin vào đồng hồ thiết bị người dùng:',
        ],
        table: {
          headers: ['Kỹ thuật', 'Bài toán giải quyết', 'Cách triển khai chuẩn Production'],
          rows: [
            ['`client_msg_id` (UUID v7 / ULID)', 'Chống gửi trùng tin nhắn hoặc trừ tiền 2 lần khi Retry do rớt ACK', 'Client sinh 1 lần duy nhất trước khi lưu Outbox; DB đặt `UNIQUE(sender_id, client_msg_id)` và trả lại kết quả cũ nếu trùng'],
            ['`server_seq` (Sequence Number)', 'Giữ thứ tự hội thoại đồng nhất trên mọi thiết bị dù đồng hồ máy bị lệch giờ (Clock Skew)', 'Server gán số thứ tự tăng dần theo từng phòng chat (hoặc Snowflake ID) khi commit vào DB'],
            ['Delta Sync (`after_seq`)', 'Đồng bộ nhanh các tin bỏ lỡ sau 5 phút ở dưới hầm mà không tải lại cả lịch sử', 'Ngay khi reconnect, gọi `GET /messages?room_id=X&after_seq=501&limit=100` để chỉ lấy phần chênh lệch'],
            ['QUIC / HTTP/3 Connection Migration', 'Giữ nguyên kết nối đang mở khi điện thoại chuyển Wi-Fi ↔ 4G làm thay đổi IP', 'QUIC định danh kết nối bằng `Connection ID` độc lập với IP:Port nên đổi mạng không phải bắt tay lại từ đầu'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Zombie Connection khi chuyển từ Wi-Fi sang 4G (Network Handover)',
        scenario: 'Người dùng bước ra khỏi quán cà phê, điện thoại tự chuyển sang 4G. Router Wi-Fi cũ không gửi gói `RST/FIN` nào cho điện thoại.',
        impact: 'WebSocket trên ứng dụng vẫn giữ trạng thái `OPEN`, người dùng nhắn tin nhưng biểu tượng đồng hồ xoay suốt 60 giây chờ TCP timeout mới phát hiện đứt mạng.',
        mitigation: 'Đăng ký lắng nghe sự kiện đổi mạng cấp OS (`NWPathMonitor` / `ConnectivityManager`) để chủ động ngắt socket cũ và mở kết nối mới tức thì, kết hợp Heartbeat Ping/Pong 15–20 giây (hoặc nâng cấp sang QUIC/HTTP/3).',
      },
      {
        title: 'Tắc nghẽn làn Outbox (Outbox Head-of-Line Blocking) vì 1 file ảnh/video quá nặng',
        scenario: 'Tài xế giao hàng đứng dưới tầng hầm sóng yếu bấm gửi 1 video quay biên nhận nặng 25 MB, sau đó bấm nút cập nhật trạng thái text *"Đã giao cho bảo vệ"*.',
        impact: 'Nếu Outbox dùng chung 1 hàng đợi FIFO tuần tự, video 25 MB bị kẹt retry liên tục sẽ chặn đứng luôn toàn bộ các tin nhắn và trạng thái nhẹ phía sau!',
        mitigation: 'Tách rõ **2 hàng đợi độc lập**: làn ưu tiên cao cho tin nhắn chữ / lệnh nghiệp vụ nhẹ và làn nền cho upload Media (nén ảnh/video cục bộ trước, upload phân mảnh Resumable Upload / TUS).',
      },
      {
        title: 'Cạm bẫy "Viên thuốc độc" (Poison Pill) — Retry vô tận lỗi 400 Bad Request',
        scenario: 'Một bản ghi trong Outbox có dữ liệu không hợp lệ (ví dụ đơn hàng đã bị khách hủy trên hệ thống, Server trả về `400 Bad Request` hoặc `422 Unprocessable Entity`), nhưng bộ Sync Worker không phân loại mã lỗi mà cứ retry mãi bằng Exponential Backoff.',
        impact: 'Bản ghi hỏng nằm kẹt vĩnh viễn ở đầu hàng đợi Outbox, chặn mọi bản ghi hợp lệ phía sau, đốt pin thiết bị và tạo hàng triệu log lỗi giả trên Server.',
        mitigation: 'Chỉ retry các lỗi tạm thời (mất mạng, timeout, `408`, `429`, `5xx`). Với lỗi nghiệp vụ vĩnh viễn (`400`, `401`, `403`, `404`, `422`), lập tức đánh dấu `FAILED`, đẩy ra khỏi hàng đợi tự động và hiển thị nút xử lý cho người dùng.',
      },
      {
        title: 'Hết hạn phiên đăng nhập (JWT Expired) khi Outbox xả tin sau 2 tiếng offline',
        scenario: 'Nhân viên kỹ thuật đi bảo trì trong khu vực không có sóng suốt 3 tiếng, lưu 40 biên bản vào Outbox. Khi ra vùng có sóng, Access Token (sống 15 phút) đã hết hạn nên cả 40 request bắn lên đều nhận `401 Unauthorized`.',
        impact: 'Nếu đánh dấu toàn bộ 40 bản ghi là `FAILED` vĩnh viễn, nhân viên sẽ mất công nhập lại toàn bộ 40 biên bản!',
        mitigation: 'Gặp `401 Unauthorized`, tạm dừng Sync Worker (KHÔNG đánh dấu `FAILED`), gọi luồng **Refresh Token** lấy Access Token mới trước rồi mới tiếp tục xả hàng đợi Outbox theo đúng thứ tự.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết kế trải nghiệm nút "Gửi tin nhắn / Xác nhận đơn" trên Mobile',
        junior: 'Khóa nút bấm và hiện vòng xoay Loading chặn cả màn hình chờ API trả `200 OK`; nếu rớt mạng thì hiện popup "Lỗi mạng" và xóa trắng ô nhập liệu.',
        senior: 'Dùng **Optimistic UI + SQLite Outbox Queue**: hiện kết quả ngay 0 ms với trạng thái `Sending`, chạy Sync Worker nền kèm `client_msg_id`, chuyển sang `Sent (✓)` khi nhận ACK hoặc cho bấm "Thử lại" nếu lỗi nghiệp vụ.',
      },
      {
        topic: 'Xử lý tái kết nối khi Server bảo trì hoặc mạng rớt hàng loạt',
        junior: 'Dùng `setInterval(reconnect, 1000)` cố định 1 giây không có giới hạn và không có Jitter.',
        senior: 'Dùng **Exponential Backoff + Full Jitter** với trần `maxCap = 30s`, reset `attempt = 0` khi kết nối ổn định quá 10 giây, và tạm dừng vòng lặp khi OS báo thiết bị hoàn toàn mất sóng để tiết kiệm pin.',
      },
      {
        topic: 'Khử trùng yêu cầu trên Backend khi Client gửi lại do rớt gói ACK',
        junior: 'Cho Client tự sinh lại `uuid` mới ở mỗi lần Retry, hoặc chỉ chặn bằng cách khóa nút bấm trên UI.',
        senior: 'Khóa nút trên UI không chống được lỗi rớt ACK ở tầng mạng! Phải sinh `client_msg_id` đúng 1 lần trước khi lưu Outbox và ép DB Backend kiểm tra `UNIQUE(user_id, client_msg_id)` trong cùng Transaction nghiệp vụ.',
      },
      {
        topic: 'Sắp xếp thứ tự tin nhắn giữa 2 người dùng ở hai múi giờ hoặc đồng hồ máy bị lệch',
        junior: 'Dùng `created_at = Date.now()` gửi từ điện thoại lên để sắp xếp khung chat.',
        senior: 'Dùng **`server_seq`** (hoặc timestamp do Server chốt) làm nguồn chân lý duy nhất cho thứ tự hiển thị; timestamp cục bộ của điện thoại chỉ dùng tạm trong vài trăm mili-giây khi tin đang ở trạng thái `PENDING`.',
      },
    ],
    myths: [
      {
        myth: 'Nếu `navigator.onLine === true` (hoặc điện thoại hiện đủ 4 vạch Wi-Fi) thì chắc chắn gửi request tới Server sẽ thành công.',
        truth:
          'Sai! `navigator.onLine` chỉ kiểm tra máy có đang gắn với một bộ định tuyến hay card mạng ảo hay không — nó vẫn trả `true` khi dây cáp quang nhà mạng bị đứt, DNS chết hoặc đang kẹt màn hình đăng nhập Wi-Fi quán cà phê. Chỉ có gửi request/heartbeat có timeout ngắn tới Server mới biết chắc mạng thông.',
      },
      {
        myth: 'TCP là giao thức tin cậy nên chỉ cần mất sóng 1 giây là ứng dụng sẽ nhận được sự kiện lỗi ngay lập tức.',
        truth:
          'TCP được thiết kế để kiên nhẫn chờ đợi gói tin quay lại khi mạng rớt tạm thời (retransmission timeout tăng dần có thể kéo dài 30–120 giây). Vì thế ứng dụng thời gian thực bắt buộc phải có Heartbeat ứng dụng và lắng nghe sự kiện đổi mạng của OS.',
      },
      {
        myth: 'Chỉ cần dùng Exponential Backoff (`1s → 2s → 4s → 8s`) là đã chống được bão Thundering Herd rồi, không cần Jitter.',
        truth:
          'Nếu 100.000 thiết bị đứt mạng cùng một giây (do sự cố cụm Load Balancer), tất cả sẽ đếm đúng 1s, 2s, 4s và tấn công Server thành từng đợt sóng đồng bộ giống hệt nhau! Phải có **Random Jitter** mới phá vỡ được sự đồng bộ đó.',
      },
      {
        myth: 'Dùng `client_msg_id` kiểu UUID v4 ngẫu nhiên hoàn toàn luôn tối ưu hiệu năng cho Database.',
        truth:
          'Về mặt chống trùng thì UUID v4 hoạt động tốt, nhưng vì hoàn toàn ngẫu nhiên nên khi đánh chỉ mục B-Tree trong MySQL/PostgreSQL ở tải cao dễ gây phân mảnh trang đĩa (page splits). Các hệ thống lớn hiện ưu tiên **UUID v7** hoặc **ULID** (nhúng timestamp tăng dần ở các bit đầu) để tối ưu tốc độ ghi Database.',
      },
    ],
    references: [
      { label: 'AWS Architecture Blog — Exponential Backoff And Jitter', url: 'https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/' },
      { label: 'Stripe Engineering — Designing Robust and Predictable APIs with Idempotency', url: 'https://stripe.com/blog/idempotency' },
      { label: 'RFC 9000 — QUIC Connection Migration (giữ kết nối khi đổi IP Wi-Fi ↔ 4G)', url: 'https://datatracker.ietf.org/doc/html/rfc9000#section-9' },
      { label: 'MDN — Offline and background operation (IndexedDB & Background Sync)', url: 'https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo / WhatsApp',
      tag: 'Offline-First Messaging',
      title: 'Tại sao bạn nhắn tin Zalo dưới hầm gửi xe mất sóng, lên mặt đất tin tự bay đi không bao giờ gửi đúp?',
      story:
        'Ngay khoảnh khắc bạn bấm nút Gửi dưới hầm chung cư không có vạch sóng nào, Zalo ghi bản tin vào bảng SQLite Outbox kèm mã định danh bất biến `cliMsgId` và hiện ngay lên màn hình với biểu tượng đồng hồ. Vừa chạy xe lên dốc hầm, hệ điều hành báo mạng 4G sẵn sàng → Zalo lập tức mở lại socket, xả tuần tự các tin trong Outbox và chạy **Delta Sync** kéo về đúng những tin bạn bè đã nhắn lúc bạn ở dưới hầm. Nếu sóng đầu dốc hầm chập chờn khiến máy gửi lặp 2 lần, Server Zalo kiểm tra `cliMsgId` trùng khớp và tự động khử bản sao trong chưa đầy 1 mili-giây.',
      takeaway: 'Cảm giác "mượt như không bao giờ mất mạng" không đến từ sóng 4G mạnh, mà đến từ kỷ luật thiết kế **SQLite Outbox + Idempotency + Delta Sync**.',
    },
    {
      app: 'Grab Driver',
      tag: 'Mobile Network Resilience',
      title: 'Cách Grab phân biệt dữ liệu "không được phép mất" và dữ liệu "cũ thì bỏ qua" trên mạng 4G ngoài đường',
      story:
        'Điện thoại tài xế Grab liên tục chạy xuyên qua các hầm chui (như hầm Thủ Thiêm, hầm Kim Liên) và chuyển trạm BTS mỗi vài phút. Grab không xử lý mọi dữ liệu theo cùng 1 kiểu Outbox: với **lệnh nhận cuốc, xác nhận đón khách và thu tiền**, hệ thống lưu Outbox bền vững kèm `Idempotency-Key` bắt buộc gửi bằng được không sót và không trùng; còn với **tọa độ GPS hiển thị xe đang chạy**, sau khi thoát hầm mất sóng 2 phút, app đẩy ngay **tọa độ mới nhất** để khách thấy vị trí thật hiện tại thay vì phát lại 120 tọa độ cũ gây nhảy bản đồ, còn chuỗi điểm cũ chỉ nén thành 1 gói nhỏ gửi nền phục vụ tính quãng đường.',
      takeaway: 'Kiến trúc sư giỏi luôn phân loại ngữ nghĩa dữ liệu: **State/Command** cần Outbox + Idempotency, còn **Realtime Telemetry (GPS)** ưu tiên giá trị mới nhất.',
    },
    {
      app: 'MoMo / ShopeePay',
      tag: 'Payment Idempotency trên 4G',
      title: 'Chống thảm họa trừ tiền 2 lần khi khách bấm thanh toán đúng lúc mạng chập chờn',
      story:
        'Khi khách hàng quét mã thanh toán tại siêu thị có sóng 4G yếu, yêu cầu `POST /pay` đã tới máy chủ ví điện tử và trừ tiền thành công, nhưng gói phản hồi `200 OK` bị rớt khiến màn hình điện thoại báo timeout. Khách vội bấm "Thử lại" lần thứ 2. Nhờ App gắn cố định header `Idempotency-Key` sinh ra cho đúng phiên thanh toán đó, Backend phát hiện khóa đã được xử lý trong bảng giao dịch và lập tức trả về biên lai thanh toán thành công của lần đầu mà **không bao giờ trừ ví khách lần thứ 2**.',
      takeaway: 'Với mọi API tạo đơn hàng hoặc trừ tiền trên mạng di động, **Idempotency Key** không phải tính năng nâng cao — đó là yêu cầu sống còn!',
    },
  ],
  lab: {
    summary: 'Thực hành mô phỏng mạng di động chập chờn (Offline / Slow 3G) bằng Chrome DevTools, kiểm chứng phân bố thuật toán Exponential Backoff + Full Jitter bằng Node.js trên Windows PowerShell và thử nghiệm cờ timeout của `curl.exe` khi mạng treo.',
    tools: ['Chrome DevTools (Network Throttling)', 'Windows PowerShell', 'Node.js', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Mô phỏng bước vào thang máy (Offline) & ra khỏi thang máy trong Chrome DevTools',
        instruction: 'Mở Chrome DevTools (**F12**) → tab **Network** → đổi ô `No throttling` thành **Offline**. Mở tab **Console** và chạy lệnh dưới đây để xem hành vi của `navigator.onLine` và cách một request `fetch` thất bại khi mất sóng.',
        command: 'console.log("onLine:", navigator.onLine); fetch("https://httpbin.org/get").catch((e) => console.log("Network error:", e.message));',
        expectedOutput: 'onLine: false\nNetwork error: Failed to fetch',
        tip: 'Thử chuyển tiếp từ Offline sang **Slow 3G** trong DevTools để tự trải nghiệm độ trễ 2.000 ms giống hệt khi đứng ở tầng hầm chung cư!',
      },
      {
        title: 'Bước 2: Kiểm chứng phân bố Exponential Backoff + Full Jitter bằng Node.js trên Windows PowerShell',
        instruction: 'Mở **Windows PowerShell** và chạy đoạn lệnh Node.js sau để quan sát sự khác biệt giữa thời gian chờ tối đa (Exponential thuần) và thời gian chờ thực tế sau khi áp dụng Full Jitter qua 7 lần retry:',
        command: 'node -e "for(let i=0;i<7;i++){const cap=Math.min(30000,1000*Math.pow(2,i));const delay=Math.floor(Math.random()*cap);console.log(\'Attempt #\'+i+\': max=\'+cap+\'ms | fullJitter=\'+delay+\'ms\');}"',
        expectedOutput: 'Attempt #0: max=1000ms | fullJitter=412ms\nAttempt #1: max=2000ms | fullJitter=1650ms\nAttempt #2: max=4000ms | fullJitter=920ms\nAttempt #3: max=8000ms | fullJitter=5410ms\nAttempt #4: max=16000ms | fullJitter=11240ms\nAttempt #5: max=30000ms | fullJitter=7830ms\nAttempt #6: max=30000ms | fullJitter=24115ms',
        tip: 'Chạy lại lệnh trên 2–3 lần để thấy mỗi máy (Client) sẽ nhận một chuỗi thời gian chờ hoàn toàn khác nhau — đó chính là cách phá vỡ bão Thundering Herd!',
      },
      {
        title: 'Bước 3: Mô phỏng Timeout ngắn chống treo Zombie Connection bằng curl.exe',
        instruction: 'Khi mạng bị treo im lặng (Server không trả lời hoặc gói ACK bị rớt), Client không thể chờ vô hạn. Chạy lệnh `curl.exe` trên Windows PowerShell gọi một endpoint cố tình trễ 5 giây nhưng đặt `--max-time 2` để chủ động cắt sớm và chuyển sang Retry:',
        command: 'curl.exe -i --max-time 2 https://httpbin.org/delay/5',
        expectedOutput: 'curl: (28) Operation timed out after 2004 milliseconds with 0 bytes received',
        tip: 'Luôn dùng `curl.exe` trên Windows PowerShell (không dùng `curl` trần vì PowerShell sẽ trỏ nhầm sang `Invoke-WebRequest`). Mã lỗi `(28)` là timeout tạm thời — đây là trường hợp ĐƯỢC PHÉP retry!',
      },
      {
        title: 'Bước 4: Thử nghiệm gửi header Idempotency-Key chuẩn chống trùng lặp',
        instruction: 'Dùng `curl.exe` mô phỏng gửi 1 yêu cầu tạo giao dịch có đính kèm khóa `Idempotency-Key` bất biến giống hệt cách app MoMo/Grab gửi từ Outbox:',
        command: 'curl.exe -s -X POST https://httpbin.org/post -H "Content-Type: application/json" -H "Idempotency-Key: msg-7f9a-2026-0001" -d "{\\"text\\":\\"Anh toi sanh roi\\"}"',
        expectedOutput: '{\n  "headers": {\n    "Content-Type": "application/json",\n    "Idempotency-Key": "msg-7f9a-2026-0001"\n  },\n  "json": {\n    "text": "Anh toi sanh roi"\n  }\n}',
        tip: 'Nếu gói phản hồi bị rớt, Sync Worker của App sẽ gửi lại chính xác request này với nguyên xi header `Idempotency-Key: msg-7f9a-2026-0001` để Backend khử trùng.',
      },
    ],
    reflectionQuestions: [
      'Tại sao nếu chỉ dùng Exponential Backoff (`1s → 2s → 4s`) mà quên thêm Jitter thì Server vẫn có nguy cơ bị đánh sập theo từng đợt sóng khi 100.000 người dùng rớt mạng cùng lúc?',
      'Chuyện gì sẽ xảy ra nếu lập trình viên lỡ tay sinh `client_msg_id` mới bên trong hàm `retry()` thay vì sinh 1 lần duy nhất lúc lưu vào Outbox?',
      'Nếu người dùng bị rớt mạng 2 tiếng rồi quay lại nhưng Access Token đã hết hạn (`401`), Sync Worker của Outbox cần xử lý thế nào để không đánh dấu hỏng oan toàn bộ tin nhắn đang chờ?',
    ],
  },
  quiz: [
    {
      id: 'm5-05-q1',
      kind: 'single',
      prompt: 'Mục đích cốt lõi của trường `client_msg_id` (Idempotency Key) khi gửi tin nhắn hoặc tạo đơn hàng trên mạng di động là gì?',
      options: [
        'Giúp Backend xác minh thứ tự thời gian phát sinh tin nhắn chính xác theo đồng hồ điện thoại gửi',
        'Giúp giao thức QUIC nhận diện đúng kết nối cũ để không bị đứt phiên khi chuyển từ Wi-Fi sang 4G',
        'Giúp Server nhận diện và khử trùng các bản gửi lặp khi Client retry do rớt ACK',
        'Giúp ứng dụng tự động nén gộp nhiều tin nhắn trong Outbox thành một gói HTTP duy nhất cho nhẹ',
      ],
      correctIndex: 2,
      explanation: 'Khi gói ACK bị rớt trên mạng di động, Client bắt buộc phải retry; việc giữ nguyên `client_msg_id` qua các lần gửi lại giúp Backend kiểm tra `UNIQUE` và khử trùng tuyệt đối 100%.',
    },
    {
      id: 'm5-05-q2',
      kind: 'incident',
      context: 'Một ứng dụng đặt đồ ăn gặp sự cố rớt cụm Load Balancer trong 20 giây khiến 80.000 app di động mất kết nối đồng loạt. Code mobile đặt thời gian thử kết nối lại cố định `2 giây` không có backoff hay jitter. Sau khi kỹ sư khởi động lại Load Balancer, hệ thống lập tức sập lại ngay sau 3 giây!',
      prompt: 'Hiện tượng này gọi là gì và giải pháp phòng chống triệt để phía Client là gì?',
      options: [
        '**Thundering Herd** → áp dụng **Exponential Backoff kèm Full Jitter** khi thử lại',
        '**Head-of-Line Blocking** → chuyển toàn bộ endpoint đăng nhập và đồng bộ sang giao thức UDP thuần',
        '**Half-open TCP Leak** → tăng thời gian `proxy_read_timeout` trên Load Balancer lên 10 phút cố định',
        '**Split-Brain Sync** → xóa sạch hàng đợi Outbox cục bộ mỗi khi ứng dụng phát hiện lỗi 503',
      ],
      correctIndex: 0,
      explanation: '80.000 thiết bị cùng nã kết nối đồng loạt mỗi 2 giây tạo ra cơn bão Thundering Herd đánh gục Server vừa khởi động. Exponential Backoff + Full Jitter làm phẳng lưu lượng tái kết nối một cách hiệu quả.',
    },
    {
      id: 'm5-05-q3',
      kind: 'single',
      prompt: 'Vì sao KHÔNG NÊN dùng thời gian `Date.now()` lấy từ điện thoại người dùng làm căn cứ duy nhất để sắp xếp thứ tự tin nhắn trong phòng chat?',
      options: [
        'Vì hàm `Date.now()` chỉ trả về độ chính xác theo giây nên nhiều tin nhắn gửi nhanh sẽ trùng mốc',
        'Vì mỗi hệ điều hành iOS và Android dùng chuẩn múi giờ Epoch khác nhau nên không so sánh trực tiếp được',
        'Vì giá trị số nguyên mili-giây của `Date.now()` vượt quá giới hạn lưu trữ trong định dạng JSON',
        'Vì đồng hồ từng thiết bị có thể lệch (Clock Skew) → phải dùng `server_seq` từ Server',
      ],
      correctIndex: 3,
      explanation: 'Đồng hồ thiết bị đầu cuối luôn không đáng tin cậy (Clock Skew). Server phải là nguồn chân lý duy nhất để ấn định thứ tự `server_seq` thống nhất cho mọi thành viên trong phòng.',
    },
    {
      id: 'm5-05-q4',
      kind: 'single',
      prompt: 'Giao thức vận chuyển hiện đại nào cho phép giữ nguyên kết nối đang mở ngay cả khi điện thoại chuyển từ Wi-Fi sang 4G (thay đổi địa chỉ IP)?',
      options: [
        'HTTP/2 trên TCP nhờ tính năng Multiplexing tự động nối lại stream khi đổi địa chỉ IP mới',
        'QUIC (HTTP/3) nhờ Connection Migration định danh phiên bằng `Connection ID`',
        'WebSocket (`wss://`) nhờ cơ chế Ping/Pong giữ nguyên 4-tuple socket xuyên qua hai nhà mạng',
        'TLS 1.3 Session Resumption trên TCP giúp gói tin tiếp tục chảy không cần bắt tay lại khi đổi IP',
      ],
      correctIndex: 1,
      explanation: 'TCP bị trói chặt vào 4-tuple IP:Port nên đổi IP là đứt phiên. QUIC/HTTP/3 dùng `Connection ID` độc lập với IP nên hỗ trợ Connection Migration mượt mà khi đổi Wi-Fi ↔ 4G.',
    },
    {
      id: 'm5-05-q5',
      kind: 'incident',
      context: 'Một app giao hàng có tính năng lưu thao tác vào Outbox SQLite. Có một đơn hàng bị khách hủy trên hệ thống nên API Backend trả về `400 Bad Request` (`ORDER_ALREADY_CANCELLED`). Tuy nhiên Sync Worker của app không kiểm tra mã lỗi mà đưa bản ghi đó vào vòng lặp Retry vô tận ở đầu hàng đợi FIFO.',
      prompt: 'Hậu quả nghiêm trọng nào đang xảy ra và cách sửa đúng kiến trúc là gì?',
      options: [
        'Tốc độ đồng bộ chỉ chậm đi đôi chút vì Exponential Backoff sẽ tự giãn lịch cho các đơn phía sau',
        'Cơ sở dữ liệu SQLite tự động khóa chỉ đọc sau 10 lần retry nên cần xóa bảng Outbox và gọi trực tiếp',
        'Gây lỗi **Poison Pill** làm tắc cả Outbox → chỉ retry lỗi tạm thời, đánh dấu `FAILED` `400/422`',
        'Gây lỗi **Duplicate Order** → chỉ cần sinh lại `Idempotency-Key` mới ở mỗi vòng retry là hết tắc',
      ],
      correctIndex: 2,
      explanation: 'Lỗi nghiệp vụ `400/422` sẽ không bao giờ tự thành công dù retry 1.000 lần; nếu không tách loại ra khỏi hàng đợi sẽ biến thành Poison Pill làm kẹt cả Outbox.',
    },
    {
      id: 'm5-05-q6',
      kind: 'single',
      prompt: 'Kỹ thuật nào giúp người dùng bấm gửi tin nhắn ngay trong thang máy mất sóng mà giao diện vẫn phản hồi tức thì 0 ms và tin vẫn tự bay đi kể cả khi họ tắt hẳn app rồi mở lại?',
      options: [
        'Kết hợp **Optimistic UI** với **Local Outbox Queue** lưu bền vững xuống SQLite/IndexedDB',
        'Dùng biến state trong RAM kết hợp hàm `setInterval` kiểm tra `navigator.onLine` mỗi 500 mili-giây',
        'Gửi thẳng tin nhắn qua `navigator.sendBeacon()` vì API này tự lưu dữ liệu vào ổ đĩa khi tắt app',
        'Bật chế độ HTTP/3 Zero-RTT để trình duyệt tự đệm toàn bộ gói tin chưa gửi qua các lần khởi động lại',
      ],
      correctIndex: 0,
      explanation: 'Biến RAM sẽ mất sạch khi tắt app; chỉ có kết hợp Optimistic UI + Outbox lưu trên ổ đĩa cục bộ (SQLite/IndexedDB) mới vừa đạt 0 ms trễ vừa bền vững dữ liệu.',
    },
  ],
  interview: [
    {
      question: 'Trong ứng dụng tài xế Grab cập nhật vị trí GPS liên tục ngoài đường 4G chập chờn, khi tài xế đi qua hầm mất sóng 2 phút rồi có sóng lại, bạn có nên dùng Outbox Queue gửi lại toàn bộ 120 tọa độ cũ không?',
      answer:
        'Cần phân loại rõ theo ngữ nghĩa dữ liệu! Với **lệnh nghiệp vụ quan trọng** (nhận đơn, xác nhận đón khách, thu tiền, tin nhắn chat), mọi bản ghi đều không được mất nên BẮT BUỘC lưu Outbox + Idempotency Key để gửi đủ. Ngược lại, với **tọa độ GPS hiển thị xe chạy real-time**, tọa độ của 2 phút trước đã lỗi thời cho bản đồ trực tiếp → nên ưu tiên đẩy **tọa độ mới nhất ngay lập tức** để khách thấy vị trí hiện tại, còn chuỗi 120 điểm cũ chỉ gom nén thành 1 gói batch nhỏ gửi nền nếu cần vẽ lại lộ trình/tính cước.',
    },
    {
      question: 'Bạn thiết kế cơ chế Idempotency phía Backend như thế nào để đảm bảo 2 request trùng `Idempotency-Key` bắn tới cùng 1 mili-giây (Race Condition) không bị ghi thành 2 đơn hàng?',
      answer:
        'Không được kiểm tra bằng kiểu `SELECT` trước rồi mới `INSERT` rời rạc vì 2 request đến song song sẽ cùng thấy "chưa có" và cùng ghi đè! Giải pháp chuẩn là: (1) Đặt ràng buộc **`UNIQUE(user_id, idempotency_key)`** ngay ở tầng Database (hoặc dùng `INSERT ... ON CONFLICT DO NOTHING`) trong cùng một **Database Transaction** với thao tác tạo đơn hàng; (2) Lưu luôn `response_status` và `response_body` của lần đầu vào bảng `idempotency_keys` (có TTL 24–72 giờ) để mọi lần retry về sau nhận lại đúng kết quả y hệt lần đầu.',
    },
    {
      question: 'Làm thế nào phát hiện nhanh một kết nối WebSocket đã bị "chết ngầm" (Half-Open TCP) trên điện thoại khi người dùng chuyển từ Wi-Fi sang 4G?',
      answer:
        'Kết hợp 3 lớp phòng thủ: (1) **Tầng hệ điều hành:** lắng nghe trực tiếp `NWPathMonitor` (iOS) / `ConnectivityManager` (Android) — ngay khi OS báo đổi giao diện mạng từ Wi-Fi sang Cellular, chủ động đóng socket cũ và mở kết nối mới trong < 500 ms mà không chờ TCP timeout; (2) **Tầng ứng dụng:** duy trì **Application Heartbeat (Ping/Pong)** chu kỳ 15–25 giây kèm read-timeout ngắn (ví dụ 5 giây không thấy Pong → coi như đứt); (3) **Tầng vận chuyển hiện đại:** nâng cấp hạ tầng sang **QUIC / HTTP/3** để hưởng lợi từ Connection Migration.',
    },
  ],
  deliverable: {
    title: 'Thiết kế đặc tả Offline-First & Idempotency cho App tài xế giao hàng tại tầng hầm chung cư',
    brief: `Tài xế giao hàng thường xuyên bấm "Đã giao thành công + chụp ảnh biên nhận" tại các tầng hầm chung cư sóng cực yếu hoặc mất sóng hoàn toàn. Hãy viết bản đặc tả kiến trúc Mobile + Backend gồm 4 phần:
1) Thiết kế bảng SQLite Outbox trên máy tài xế (các cột cần thiết và vòng đời trạng thái)
2) Thiết kế API Backend đảm bảo Idempotency tuyệt đối (gửi lặp 5 lần hay 2 lần song song vẫn chỉ cập nhật đơn và nhắn SMS khách đúng 1 lần)
3) Chiến lược tách làn upload ảnh 4 MB và cơ chế Retry khi gặp lỗi mạng vs lỗi 400 / 401
4) Quy trình đồng bộ bù (Delta Sync) khi tài xế thoát hầm lên mặt đất.`,
    rubric: [
      '25% Thiết kế đầy đủ bảng SQLite Outbox (`client_action_id` PK dùng UUID v7, `order_id`, `payload_json`, `photo_path`, `status`, `retry_count`, `next_retry_at`) + Optimistic UI',
      '30% Thiết kế API Backend nhận `Idempotency-Key`, xử lý chống Race Condition bằng `UNIQUE` constraint trong Transaction DB và lưu lại response cũ trả về khi trùng',
      '25% Tách làn ảnh (nén xuống ≤ 300 KB + Resumable Upload), áp dụng Exponential Backoff + Full Jitter và phân loại chuẩn lỗi Retryable (`5xx`/timeout) vs `401` (refresh token) vs `400` (FAILED)',
      '20% Thiết kế luồng OS Network Listener + Delta Sync (`after_seq` / `updated_since`) để kéo đơn mới ngay khi có sóng lại',
    ],
    sampleSolution: `1) Bảng SQLite Outbox trên máy tài xế:
- Bảng outbox_actions(client_action_id TEXT PRIMARY KEY, order_id TEXT, action_type TEXT, payload_json TEXT, photo_local_path TEXT, status TEXT, retry_count INT, next_retry_at INT, created_at INT).
- Vòng đời status: PENDING -> SYNCING -> DONE (hoặc FAILED nếu lỗi nghiệp vụ 4xx).
- Khi tài xế bấm "Đã giao": sinh client_action_id (UUID v7) đúng 1 lần, lưu vào SQLite và cập nhật ngay UI sang trạng thái "Đã lưu cục bộ - chờ đồng bộ" (0 ms trễ).

2) API Backend đảm bảo Idempotency tuyệt đối:
- Endpoint: POST /api/v1/orders/:id/deliver kèm header bắt buộc Idempotency-Key: <client_action_id>.
- Trong cùng 1 DB Transaction:
  + Thử INSERT vào bảng idempotency_keys(driver_id, key, status, response_json) có ràng buộc UNIQUE(driver_id, key).
  + Nếu vi phạm UNIQUE (tức là bản Retry hoặc Race Condition song song): KHÔNG trừ kho, KHÔNG gửi SMS khách lần 2 — đọc và trả về ngay response_json đã lưu ở lần xử lý đầu tiên.
  + Nếu chưa tồn tại: cập nhật trạng thái đơn hàng, ghi sự kiện gửi SMS vào bảng Outbox phía Server, lưu response_json và commit transaction.

3) Tách làn ảnh & Chiến lược Retry thông minh:
- Nén ảnh cục bộ ngay trên điện thoại xuống <= 300 KB (WebP/JPEG) và tách sang làn Media Queue dùng Resumable Upload (upload theo từng mảnh 128 KB) để không chặn các lệnh cập nhật trạng thái chữ nhẹ.
- Sync Worker chạy Exponential Backoff + Full Jitter (base 1s, maxCap 30s).
- Phân loại lỗi:
  + Mất mạng / Timeout / 429 / 5xx -> tăng retry_count và hẹn next_retry_at.
  + 401 Unauthorized -> tạm dừng Worker, gọi Refresh Token rồi chạy lại (KHÔNG đánh dấu FAILED).
  + 400 / 404 / 422 -> đánh dấu FAILED ngay để tránh Poison Pill và thông báo cho tài xế.

4) Khôi phục tức thì khi thoát hầm (OS Listener + Delta Sync):
- Lắng nghe sự kiện mạng từ OS (NWPathMonitor / ConnectivityManager): ngay khi có 4G trở lại, reset backoff về 0, xả hàng đợi Outbox và gọi GET /api/v1/driver/sync?after_seq=<last_seq> để tải bù các đơn mới được điều phối trong lúc ở dưới hầm.`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Nếu một lỗi ở Backend (lỗi 400 Bad Request do đơn đã bị khách hủy) xảy ra với bản ghi đầu tiên trong Outbox, nhưng App Mobile lại cứ retry mãi bằng Exponential Backoff, hậu quả vận hành là gì?',
      expectedPoints: 'Tạo ra lỗi **Poison Pill (Viên thuốc độc)** làm tắc nghẽn toàn bộ hàng đợi Outbox phía sau, đốt pin điện thoại và xả hàng triệu request rác lên hệ thống giám sát! Phải phân loại chặt mã lỗi: chỉ retry lỗi tạm thời (timeout, mất mạng, `429`, `502/503/504`); tuyệt đối KHÔNG retry lỗi `400/403/404/422` mà đánh dấu `FAILED` ngay (riêng `401` thì Refresh Token trước rồi thử lại).',
    },
    {
      role: 'Tech Lead',
      question: 'Tại sao nhiều ứng dụng chat và fintech hiện đại lại chọn UUID v7 hoặc ULID thay vì UUID v4 ngẫu nhiên hoàn toàn cho `client_msg_id`?',
      expectedPoints: 'UUID v4 hoàn toàn ngẫu nhiên nên khi chèn vào chỉ mục B-Tree trong Database sẽ nhảy lung tung vào các trang đĩa ngẫu nhiên, gây phân mảnh trang (page split) và giảm mạnh tốc độ ghi ở tải cao. UUID v7 / ULID nhúng **timestamp ở các bit đầu** nên tăng dần gần như tuần tự, giúp ghi cuối B-Tree cực nhanh (nhưng vẫn phải dùng `server_seq` để chốt thứ tự hiển thị vì đồng hồ client có thể lệch).',
    },
    {
      role: 'Security Lead',
      question: 'Vì ứng dụng lưu toàn bộ dữ liệu giao hàng và tin nhắn chưa gửi vào bảng SQLite Outbox cục bộ trên điện thoại, rủi ro bảo mật nào phát sinh nếu điện thoại bị mất cắp hoặc bị cài mã độc đọc file, và bạn bảo vệ thế nào?',
      expectedPoints: 'Lưu văn bản thuần (plaintext) trong SQLite trên thiết bị có nguy cơ lộ thông tin cá nhân khách hàng (SĐT, địa chỉ, nội dung nhạy cảm) khi máy bị root/jailbreak hoặc trích xuất bản sao lưu. Giải pháp: (1) Mã hóa cơ sở dữ liệu cục bộ bằng **SQLCipher** (AES-256) với khóa lưu trong **iOS Keychain / Android Keystore**; (2) Xóa sạch bản ghi Outbox và ảnh tạm ngay sau khi nhận ACK `DONE` (hoặc ngay khi người dùng đăng xuất); (3) Tuyệt đối không lưu mật khẩu hay Access Token trong bảng Outbox.',
    },
  ],
};

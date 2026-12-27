import type { Lesson } from '../../types';

export const m5_01_polling: Lesson = {
  slug: 'm5-01-polling',
  module: 5,
  order: 1,
  code: '5.1',
  title: 'Polling & Long-polling',
  subtitle: 'Hiểu vì sao Short Polling làm quá tải Server bằng hàng triệu request rỗng, và cách Long-polling giữ kết nối chờ sự kiện ngay trên HTTP thuần.',
  minutes: 20,
  level: 'beginner',
  simulator: 'realtime-compare',
  practicalGoal: {
    goal: 'Hiểu tận gốc giới hạn kéo (Pull) của HTTP truyền thống, chọn đúng giữa Short Polling, Adaptive Polling và Long-polling, đồng thời tự cấu hình được timeout, cursor chống mất tin và chống bão tái kết nối ngoài thực tế.',
    applications: [
      {
        situation: 'Làm màn hình chờ thanh toán QR VietQR / VNPay / MoMo',
        howYouUseIt: 'Biết cách giữ vòng lặp kiểm tra trạng thái đơn chuyển từ `PENDING` sang `PAID` có giới hạn thời gian sống bằng mã QR, dừng khi ẩn tab và không làm sập máy chủ thanh toán.',
      },
      {
        situation: 'Theo dõi tác vụ chạy nền lâu (xuất báo cáo Excel 500.000 dòng, render video)',
        howYouUseIt: 'Thiết kế API bất đồng bộ trả `202 Accepted` kèm `Retry-After` và dùng Adaptive Polling + `ETag` (`304 Not Modified`) thay vì dựng WebSocket cồng kềnh không cần thiết.',
      },
      {
        situation: 'Debug sự cố `504 Gateway Timeout` hàng loạt hoặc lỗi "treo tab thứ 7" trên production',
        howYouUseIt: 'Phát hiện ngay lệch timeout giữa App Server và Nginx/Cloudflare, hoặc lỗi cạn 6 kết nối/domain trên HTTP/1.1 để bật HTTP/2 và sửa dứt điểm.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'QA / Tester', 'DevOps / SRE'],
  },
  outcomes: [
    'Giải thích từ nguyên lý gốc vì sao HTTP Request/Response chuẩn không cho Server tự chủ động gọi xuống trình duyệt',
    'So sánh định lượng lưu lượng request, độ trễ và tài nguyên Server giữa Short Polling, Adaptive Polling và Long-polling',
    'Thiết kế đúng vòng đời Long-polling với `since` cursor, timeout `204 No Content` nhỏ hơn Proxy và Exponential Backoff + Jitter',
    'Nhận diện và phòng tránh 4 cạm bẫy production: cạn Blocking Thread Pool, Thundering Herd, giới hạn 6 kết nối HTTP/1.1 và Proxy `504`',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Trình duyệt An', sublabel: 'setInterval / fetch', x: 160, y: 145 },
    { id: 'client2', kind: 'phone', label: '100.000 máy khác', sublabel: 'Cùng mở trang chờ', x: 160, y: 365 },
    { id: 'lb', kind: 'lb', label: 'Reverse Proxy', sublabel: 'Nginx (timeout 60s)', x: 460, y: 235 },
    { id: 'server', kind: 'server', label: 'API Server', sublabel: 'Quản lý chờ sự kiện', x: 770, y: 145 },
    { id: 'db', kind: 'db', label: 'Event / DB', sublabel: 'Trạng thái đơn hàng', x: 770, y: 345 },
  ],
  edges: [
    { from: 'client', to: 'lb', label: 'HTTP GET' },
    { from: 'client2', to: 'lb', label: 'HTTP GET', dashed: true },
    { from: 'lb', to: 'server', label: 'Forward' },
    { from: 'server', to: 'db', label: 'Kiểm tra / Lắng nghe' },
  ],
  steps: [
    {
      title: 'Bức tường đầu tiên: HTTP truyền thống chỉ có Client mới được chủ động hỏi',
      shortTitle: 'HTTP kéo Pull',
      phase: 'problem',
      body: 'Giao thức HTTP được thiết kế theo mô hình **Request → Response** giống như đi mua đồ ngoài quầy: Client phải lên tiếng hỏi trước thì Server mới được trả lời. Hơn nữa, máy người dùng thường nằm sau Router Wi-Fi / NAT nhà mạng nên Server hoàn toàn **không thể tự mở kết nối ngược** xuống trình duyệt.',
      visibleNodes: ['client', 'server', 'db'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Client phải gọi trước' },
        { from: 'server', to: 'client', type: 'response', label: 'Server chỉ trả lời rồi đóng' },
      ],
      metrics: { 'Chủ động gọi': 'Chỉ Client', 'Mô hình': 'Request / Response' },
    },
    {
      title: 'Khi đơn hàng đổi trạng thái, trình duyệt hoàn toàn mù tịt nếu không bấm F5',
      shortTitle: 'F5 thủ công',
      phase: 'problem',
      body: 'Anh An vừa đặt đơn GrabFood #99 và ngồi nhìn màn hình. 11 giây sau, tài xế bấm nhận đơn và Database cập nhật `ASSIGNED`. Nhưng trên trình duyệt của An vẫn hiện *"Đang tìm tài xế..."* vì Server không tự đẩy tín hiệu xuống được — bắt người dùng tự bấm F5 liên tục là trải nghiệm thảm họa.',
      visibleNodes: ['client', 'server', 'db'],
      highlight: ['db', 'server'],
      packets: [
        { from: 'db', to: 'server', type: 'event', label: 'Đơn #99 đã có tài xế!' },
        { from: 'server', to: 'client', type: 'lost', label: 'Không tự đẩy xuống được' },
      ],
      metrics: { 'Độ trễ hiện tại': 'Vô hạn (chờ F5)', 'Trải nghiệm': 'Rất tệ' },
    },
    {
      title: 'Giải pháp đầu tiên: Short Polling — hẹn giờ cứ 2 giây hỏi Server một lần!',
      shortTitle: 'Short Polling',
      phase: 'problem',
      body: 'Cách nghĩ tự nhiên nhất là viết `setInterval` cho trình duyệt tự gọi `GET /orders/99` cứ mỗi 2 giây. Nếu mất 3 phút (180 giây) tài xế mới nhận đơn, trình duyệt phải gửi tới **90 request**, trong đó **89 request trả về dữ liệu cũ rích giống hệt nhau**!',
      callouts: [
        {
          kind: 'myth',
          title: 'Request trả về rỗng nhưng vẫn rất tốn kém',
          text: 'Mỗi request Short Polling đều kèm 500–1.000 byte HTTP Header + Cookie, buộc Server phải xác thực JWT, phân tích JSON và truy vấn lại DB/Cache.',
        },
      ],
      visibleNodes: ['client', 'lb', 'server', 'db'],
      highlight: ['client', 'server'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /orders/99 (giây thứ 2)' },
        { from: 'lb', to: 'server', type: 'request', label: 'Có gì mới chưa?' },
        { from: 'server', to: 'db', type: 'request', label: 'SELECT status FROM orders' },
        { from: 'server', to: 'client', type: 'response', label: '200 OK { changed: false }' },
      ],
      metrics: { 'Request thừa': '≈ 98%', 'Độ trễ trung bình': '1 – 2 giây' },
    },
    {
      title: 'Cơn ác mộng quy mô: 100.000 máy cùng Short Polling làm nghẽn cả hệ thống',
      shortTitle: 'Bão 100k máy',
      phase: 'problem',
      body: 'Khi 100.000 người dùng cùng mở màn hình chờ kết quả và mỗi máy hỏi 2 giây/lần, hệ thống phải gánh **50.000 request mỗi giây liên tục** dù chẳng có đơn hàng nào thay đổi! Dùng thêm `ETag` (`304 Not Modified`) giúp giảm dung lượng body trả về, nhưng hàng chục nghìn request/giây vẫn đốt sạch CPU Reverse Proxy và API Server.',
      visibleNodes: ['client', 'client2', 'lb', 'server', 'db'],
      highlight: ['client2', 'lb', 'server'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /orders (liên tục)' },
        { from: 'client2', to: 'lb', type: 'request', label: '50.000 req/giây tràn vào!' },
        { from: 'lb', to: 'server', type: 'error', label: 'CPU 100% — nghẽn cổ chai!' },
      ],
      metrics: { 'Lưu lượng': '50.000 QPS rỗng', 'Tải CPU': 'Quá tải nặng' },
    },
    {
      title: 'Bước ngoặt: Long-polling — hỏi một lần rồi "ngồi chờ" ngay tại Server',
      shortTitle: 'Giữ kết nối',
      phase: 'setup',
      body: 'Các kỹ sư nảy ra ý tưởng cực kỳ thông minh: thay vì trả về rỗng ngay lập tức, Server **treo (hold) HTTP request lại trong bộ nhớ** tối đa 25–30 giây nếu chưa có sự kiện mới. Kết nối TCP vẫn mở hoàn toàn yên lặng, không hề tốn thêm một request hay byte Header nào trong suốt lúc chờ đợi.',
      callouts: [
        {
          kind: 'key',
          title: 'Vẫn là HTTP thuần 100%',
          text: 'Long-polling không đổi giao thức — trình duyệt chỉ gửi một lệnh `fetch()` bình thường và chờ Server trả Response muộn hơn một chút.',
        },
      ],
      visibleNodes: ['client', 'lb', 'server', 'db'],
      highlight: ['server'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /events?since=104 (chờ 25s)' },
        { from: 'lb', to: 'server', type: 'request', label: 'Giữ request trong RAM (Pending)' },
      ],
      metrics: { 'Trạng thái HTTP': 'Pending (đang treo)', 'Header lặp lại': '0 byte/giây' },
    },
    {
      title: 'Sự kiện xảy ra ở giây thứ 11 → Server xả dữ liệu xuống NGAY LẬP TỨC!',
      shortTitle: 'Trả tức thì',
      phase: 'solution',
      body: 'Đúng giây thứ 11 khi tài xế bấm nhận đơn #99, `Event / DB` bắn tín hiệu sang API Server. Server lập tức lấy kết nối đang treo của anh An ra, xả thẳng `200 OK` kèm dữ liệu sự kiện `#105`. Độ trễ giảm từ 1–2 giây xuống chỉ còn **≈ 30 ms** (bằng đúng 1 lượt truyền mạng)!',
      callouts: [
        {
          kind: 'good',
          title: 'Vừa giảm >90% request, vừa nhanh gần như tức thì',
          text: 'Client biết tin ngay trong tích tắc sự kiện phát sinh thay vì phải chờ hết chu kỳ đồng hồ `setInterval`.',
        },
      ],
      visibleNodes: ['client', 'lb', 'server', 'db'],
      highlight: ['db', 'server', 'client'],
      packets: [
        { from: 'db', to: 'server', type: 'event', label: 'Event #105: DriverAssigned' },
        { from: 'server', to: 'lb', type: 'response', label: '200 OK (Event #105)' },
        { from: 'lb', to: 'client', type: 'response', label: 'Cập nhật UI ngay (~30 ms)!' },
      ],
      metrics: { 'Độ trễ nhận tin': '≈ 30 ms (gần tức thì)', 'Request rỗng': 'Giảm > 90%' },
    },
    {
      title: 'Hết giờ chờ (25s) → Trả `204 No Content` sạch sẽ & nối lại kèm `since`',
      shortTitle: 'Timeout & Loop',
      phase: 'solution',
      body: 'Nếu đợi hết 25 giây vẫn chưa có tin mới, Server **chủ động trả `204 No Content`** (trước khi Nginx cắt ngang ở giây 60 bằng lỗi `504 Gateway Timeout`). Nhận xong dữ liệu `#105` hoặc `204`, trình duyệt lập tức mở vòng Long-polling tiếp theo kèm mốc **`?since=105`** để không bao giờ bỏ sót sự kiện rơi vào khe hở vài mili-giây lúc mở lại.',
      callouts: [
        {
          kind: 'changed',
          title: 'Quy tắc vàng: Server Timeout < Proxy Timeout',
          text: 'Luôn để App Server tự đóng ở 25–30s (nhỏ hơn 60s của Nginx/Cloudflare) để hệ thống giám sát không nổ cảnh báo lỗi `504` giả.',
        },
      ],
      visibleNodes: ['client', 'lb', 'server'],
      highlight: ['lb', 'client'],
      packets: [
        { from: 'server', to: 'lb', type: 'response', label: '204 No Content (hết 25s)' },
        { from: 'lb', to: 'client', type: 'response', label: '204 No Content' },
        { from: 'client', to: 'lb', type: 'request', label: 'GET /events?since=105 (vòng mới)' },
      ],
      metrics: { 'Timeout Server': '25 – 30 giây', 'Timeout Nginx': '60 giây (luôn lớn hơn)' },
    },
    {
      title: 'Cạm bẫy Production: Thundering Herd (Bão tái kết nối đồng loạt)',
      shortTitle: 'Bão Reconnect',
      phase: 'problem',
      body: 'Điều gì xảy ra nếu 50.000 người cùng xem đồng hồ đếm ngược Flash Sale và Server phát 1 sự kiện cho tất cả cùng lúc (hoặc Server vừa restart)? Cả 50.000 máy nhận phản hồi và lập tức gọi lại `GET /events` trong **cùng một tích tắc**, đánh sập Load Balancer! Phải thêm **Random Jitter** (trễ ngẫu nhiên 100–2000 ms) và dùng **HTTP/2** để tránh bão bắt tay TCP/TLS.',
      callouts: [
        {
          kind: 'key',
          title: 'Bắt buộc dùng Async Server (Event Loop)',
          text: 'Giữ 50.000 kết nối chờ đòi hỏi Node.js / Go / Netty (Non-blocking I/O) — tuyệt đối không làm trên server Blocking Thread như PHP-FPM cổ điển!',
        },
      ],
      visibleNodes: ['client', 'client2', 'lb', 'server'],
      highlight: ['client2', 'lb'],
      packets: [
        { from: 'server', to: 'lb', type: 'event', label: 'Broadcast: Mở bán 12:00!' },
        { from: 'client', to: 'lb', type: 'request', label: 'Reconnect (+ jitter 350ms)' },
        { from: 'client2', to: 'lb', type: 'request', label: '50k máy giãn nhịp (+ jitter)' },
      ],
      metrics: { 'Phòng chống bão': 'Random Jitter + HTTP/2', 'Server Model': 'Non-blocking / Async' },
    },
    {
      title: 'Tóm tắt: Khi nào nên chọn Short Polling, Adaptive Polling hay Long-polling?',
      shortTitle: 'Khi nào dùng?',
      phase: 'recap',
      body: 'Polling chạy trên HTTP thuần nên **vượt 100% tường lửa doanh nghiệp** và dễ triển khai nhất. Chọn **Short/Adaptive Polling (+ `ETag`)** khi chỉ cần cập nhật mỗi 10–60 giây (dashboard, xuất Excel); chọn **Long-polling** khi cần phản hồi dưới 1 giây nhưng môi trường chặn WebSocket/SSE hoặc cần làm lớp dự phòng (fallback).',
      visibleNodes: ['client', 'lb', 'server', 'db'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'HTTP thuần vượt mọi proxy' },
        { from: 'server', to: 'client', type: 'response', label: 'Ổn định & dễ vận hành' },
      ],
      metrics: { 'Bước tiếp theo': 'Thử trên Realtime Simulator', 'Bài 5.2': 'Nâng cấp lên SSE' },
    },
  ],
  theory: {
    intro:
      'Trước khi Server-Sent Events (SSE) và WebSocket phổ biến, toàn bộ ứng dụng web thời gian thực từ Gmail đến Facebook Chat đời đầu đều phải "bẻ cong" giao thức HTTP Request/Response bằng kỹ thuật Polling và Long-polling. Hiểu rõ giới hạn của chúng giúp bạn chọn đúng công cụ mà không "dùng dao mổ trâu giết gà".',
    beginnerAnalogy: {
      headline: 'Short Polling giống "gọi quán trà sữa cứ 2 phút hỏi Xong chưa?", còn Long-polling giống "giữ máy chờ quán pha xong thì báo ngay"!',
      story:
        '- **Short Polling:** Bạn đặt cốc trà sữa ShopeeFood rồi cứ đúng 2 phút lại gọi điện cho quán hỏi *"Xong chưa anh?"* — *"Chưa em!"*. Suốt 30 phút bạn gọi 15 cuộc, cả bạn lẫn chủ quán đều kiệt sức chỉ để nghe và trả lời *"Chưa"*!\n- **Long-polling:** Bạn gọi một cuộc duy nhất rồi dặn *"Em giữ máy chờ đây, lúc nào dán nắp xong anh hô lên nhé"*. Chủ quán yên tâm pha chế không bị làm phiền; vừa làm xong quán nói *"Xong rồi!"* là bạn biết ngay trong tích tắc.\n- **Timeout 25 giây & gọi lại:** Vì nhà mạng tự động cắt cuộc gọi nếu giữ máy quá 60 phút, nên đến phút 25 quán chủ động nhắc *"Vẫn chưa xong, em tắt máy gọi lại để khỏi đứt sóng đột ngột nhé"* (`204 No Content`).\n- **Cursor (`since`) & Jitter:** Khi gọi lại, bạn luôn nhắc *"Lúc nãy em nghe tới đơn số 104 rồi"* (`?since=104`) để không bị bỏ sót tin nào lúc vừa tắt máy; và nếu cả 500 khách cùng bị rớt sóng thì mỗi người đợi ngẫu nhiên vài giây rồi hãy bấm gọi lại (Jitter) để khỏi sập tổng đài!',
      mapping: [
        { realLife: 'Cứ 2 phút gọi điện hỏi "Xong chưa?"', techConcept: 'Short Polling (`setInterval`)', meaning: 'Đơn giản nhưng tạo bão request rỗng, tốn CPU, pin và băng thông HTTP Header.' },
        { realLife: 'Giữ máy im lặng chờ quán hô "Xong!"', techConcept: 'Long-polling (Held HTTP Request)', meaning: 'Server treo HTTP request trong RAM và phản hồi ngay khi sự kiện phát sinh.' },
        { realLife: 'Chủ động tắt máy ở phút 25 rồi gọi lại', techConcept: 'Server Timeout (`204 No Content`)', meaning: 'Đóng vòng chờ sớm hơn ngưỡng 60s của Proxy/NAT để tránh lỗi `504 Gateway Timeout`.' },
        { realLife: 'Nhắc "em mới nhận tới đơn #104"', techConcept: 'Cursor (`?since=104`)', meaning: 'Bù lại mọi sự kiện phát sinh trong khe hở vài mili-giây lúc Client mở lại kết nối.' },
        { realLife: 'Mỗi khách đợi ngẫu nhiên vài giây rồi gọi lại', techConcept: 'Random Jitter + Exponential Backoff', meaning: 'Tránh hàng vạn máy gọi lại cùng một tích tắc gây sập Server (Thundering Herd).' },
      ],
    },
    sections: [
      {
        heading: '1. Tại sao HTTP thuần không tự đẩy dữ liệu xuống được? (First Principles)',
        paragraphs: [
          'Nhiều người mới thắc mắc: *"Tại sao khi có tin nhắn mới, Server không tự gửi thẳng 1 gói HTTP về trình duyệt của tôi luôn cho nhanh?"*. Có hai lý do nền tảng ở tầng giao thức và hạ tầng mạng Internet:',
          'Thứ nhất, **HTTP được thiết kế bất đối xứng (Client-initiated)**: chỉ Client được gửi Request, Server chỉ được lắng nghe trên cổng cố định (80/443) và trả Response cho Request vừa nhận.',
          'Thứ hai, **NAT và tường lửa gia đình/nhà mạng**: điện thoại hay laptop của bạn không có IP công cộng cố định và không mở cổng lắng nghe — Router Wi-Fi chặn toàn bộ kết nối lạ từ bên ngoài gọi vào. Vì vậy, mọi kỹ thuật real-time trên web (từ Polling, SSE đến WebSocket) đều bắt buộc **Client phải là người chủ động mở kết nối ra ngoài trước**.',
        ],
        bullets: [
          '**Pull (Kéo):** Client tự định kỳ đi hỏi Server (Short Polling, Adaptive Polling).',
          '**Simulated Push (Giả lập Đẩy):** Client mở sẵn 1 đường HTTP chờ và để Server giữ lại cho tới khi có sự kiện (Long-polling).',
        ],
      },
      {
        heading: '2. So sánh định lượng: Short Polling vs Adaptive Polling vs Long-polling',
        paragraphs: [
          'Giả sử hệ thống cổng thanh toán có **10.000 người dùng** đang mở màn hình chờ kết quả quét mã VietQR (trung bình mất 60 giây người dùng mới bấm chuyển khoản xong — tức chỉ có đúng 1 sự kiện đổi trạng thái mỗi phút trên mỗi người):',
        ],
        table: {
          headers: ['Tiêu chí', 'Short Polling (2 giây)', 'Adaptive Polling + ETag', 'Long-polling (timeout 25s)'],
          rows: [
            ['Tổng Request / phút', '**300.000 req/phút** (5.000 QPS)', '≈ 90.000 req/phút (giãn 2s → 5s → 10s)', '**≈ 24.000 – 34.000 req/phút** (giảm ~10×)'],
            ['Độ trễ nhận kết quả', 'Trung bình 1s (tối đa 2s)', '2 – 10 giây tùy giai đoạn', '**Gần tức thì** (≈ 30 ms, chỉ bằng 1/2 RTT)'],
            ['Kết nối mở đồng thời', 'Rất thấp (đóng sau ~20 ms)', 'Rất thấp (stateless hoàn toàn)', '**Rất cao** (10.000 kết nối treo song song)'],
            ['Mô hình Server cần', 'Mọi server (PHP-FPM, Java, Go)', 'Mọi server + rất dễ cache CDN/Redis', 'Bắt buộc Async / Event Loop (Node.js, Go, Netty)'],
            ['Tiết kiệm Payload', 'Kém nếu trả JSON đầy đủ', '**Tốt** (trả `304 Not Modified` rỗng body)', '**Rất tốt** khi ít sự kiện (0 request trong lúc chờ)'],
            ['Phù hợp nhất cho', 'Prototype nhanh, ít user', 'Xuất Excel, build CI/CD, dashboard 30s', 'Chat dự phòng, màn hình QR cần tức thì qua HTTP'],
          ],
        },
      },
      {
        heading: '3. Giải phẫu chu trình Long-polling chuẩn Production (Cursor, Timeout & AbortController)',
        paragraphs: [
          'Lỗi nghiêm trọng nhất khi sinh viên hay Junior tự code Long-polling là **quên tham số mốc `since` (cursor)**. Hãy tưởng tượng lúc `t = 10.000 ms`, sự kiện `#105` tới và Server trả `200 OK` đóng request lại.',
          'Đúng lúc Client đang xử lý JSON và trên đường gửi request Long-polling mới (mất 50 ms), sự kiện `#106` lại phát sinh lúc `t = 10.020 ms`! Nếu Server chỉ dùng `EventEmitter` trong RAM mà không tra lại các sự kiện có `id > since` trong DB/Redis, sự kiện `#106` sẽ **bốc hơi vĩnh viễn**.',
          'Bên cạnh đó, Client phải gắn `AbortController` để hủy kết nối khi người dùng chuyển trang, tôn trọng `document.visibilityState` để không đốt pin khi ẩn tab, và dùng **Exponential Backoff + Random Jitter** mỗi khi gặp lỗi mạng hoặc `502`/`503`:',
        ],
        code: {
          language: 'javascript',
          caption: 'Client-side Long-polling chuẩn production: có cursor, AbortController và Backoff + Jitter',
          content: `let lastEventId = 0;

async function startLongPoll(signal) {
  let baseDelayMs = 1000;

  while (!signal.aborted) {
    try {
      // Luon gui moc lastEventId de Server tra bu su kien trong khe ho reconnect
      const res = await fetch(\`/api/events?since=\${lastEventId}\`, { signal });

      if (res.status === 200) {
        const events = await res.json();
        for (const ev of events) {
          renderEvent(ev);
          lastEventId = ev.id;
        }
        baseDelayMs = 1000;
      } else if (res.status === 204) {
        // Het 25s khong co tin moi -> binh thuong, mo vong tiep theo ngay
        baseDelayMs = 1000;
      } else {
        throw new Error(\`HTTP \${res.status}\`);
      }
    } catch (err) {
      if (signal.aborted) break;
      // Exponential Backoff + Random Jitter tranh bao Thundering Herd
      const jitter = Math.floor(Math.random() * 1000);
      const waitMs = Math.min(baseDelayMs, 30000) + jitter;
      await new Promise((r) => setTimeout(r, waitMs));
      baseDelayMs = Math.min(baseDelayMs * 2, 30000);
    }
  }
}`,
        },
      },
      {
        heading: '4. Góc nhìn Backend: Tại sao Blocking Thread chết đứng còn Event Loop sống khỏe?',
        paragraphs: [
          'Sự khác biệt lớn nhất khi chuyển từ Short Polling sang Long-polling nằm ở **cách Server giữ kết nối đang chờ (Concurrency Model)**. Với các server truyền thống theo mô hình "1 Request = 1 OS Thread/Process đồng bộ" (như PHP-FPM cấu hình 100 worker hoặc Tomcat cũ 200 thread), mỗi request Long-polling đang đứng chờ sẽ khóa chặt 1 worker và ngốn 1–2 MB RAM stack. Chỉ cần đúng **200 người dùng mở trang cùng lúc** là toàn bộ hệ thống treo cứng hoàn toàn dù CPU chỉ mới chạy 2%!',
          'Ngược lại, các nền tảng **Non-blocking I/O / Event-driven** (Node.js Event Loop, Go Goroutines, Java Virtual Threads / Netty, Rust Tokio) sử dụng cơ chế `epoll`/`kqueue` của nhân hệ điều hành để theo dõi hàng chục nghìn socket đang ngủ yên chỉ với vài KB RAM mỗi kết nối. Nhờ vậy, một máy chủ 4 GB RAM có thể dễ dàng giữ 50.000 kết nối Long-polling song song mà vẫn còn dư tài nguyên phục vụ API khác.',
        ],
        bullets: [
          '**Quy tắc timeout phân tầng:** App Server (`25s`) < Nginx/ALB (`60s`) < Cloudflare (`100s`) < Client fetch timeout (`35s`).',
          '**Tối ưu khi ẩn tab:** Kết hợp `Page Visibility API` để tạm dừng Polling hoặc tăng chu kỳ lên 30–60s khi người dùng không nhìn vào tab, giúp giảm 40–60% tải Server thực tế.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Cạn kiệt Thread Pool trên Server đồng bộ (Blocking I/O)',
        scenario: 'Đội phát triển viết API Long-polling trên PHP-FPM (giới hạn 100 worker) hoặc Django WSGI đồng bộ, bên trong dùng vòng `while` + `sleep(1)` chờ DB có bản ghi mới.',
        impact: 'Chỉ cần **100 người dùng** mở màn hình cùng lúc là toàn bộ website tê liệt hoàn toàn, người thứ 101 gặp lỗi `504` dù CPU Server chỉ ở mức 2%!',
        mitigation: 'Chỉ triển khai Long-polling trên runtime bất đồng bộ (Node.js, Go, Netty, Java Virtual Threads, ASGI) kết hợp cơ chế pub/sub event thay vì vòng lặp `sleep` query DB.',
      },
      {
        title: 'Thundering Herd (Bão tái kết nối đồng loạt)',
        scenario: 'Server phát một sự kiện broadcast cho 50.000 người dùng cùng lúc (ví dụ: mở bán Flash Sale đúng 12:00:00), hoặc Restart 1 node khiến cả 50.000 kết nối Long-polling kết thúc trong cùng 1 giây.',
        impact: 'Cả 50.000 trình duyệt lập tức gửi `GET /events` trở lại trong cùng 100 ms → bão bắt tay TLS + xác thực JWT đánh sập Load Balancer và Database.',
        mitigation: 'Thêm **Random Jitter** phía Client khi reconnect sau lỗi hoặc sau broadcast lớn, bật **HTTP/2** để tái sử dụng kết nối TCP/TLS có sẵn, và tách cụm Edge nhận Long-polling riêng.',
      },
      {
        title: 'Nghẽn "tab thứ 7" do giới hạn 6 kết nối/domain trên HTTP/1.1',
        scenario: 'Ứng dụng vẫn chạy HTTP/1.1 và mỗi tab mở 1 kết nối Long-polling treo 30 giây. Nhân viên vận hành mở liền 7 tab chi tiết đơn hàng trên cùng domain `erp.company.vn`.',
        impact: 'Trình duyệt giới hạn tối đa **6 kết nối TCP đồng thời trên mỗi origin** với HTTP/1.1 → 6 tab đầu chiếm sạch 6 slot, khiến tab thứ 7 (và mọi lệnh tải ảnh/nút bấm trên 6 tab kia) bị **đóng băng hoàn toàn**!',
        mitigation: 'Bật **HTTP/2** (ghép hàng trăm luồng song song trên 1 kết nối TCP duy nhất) hoặc dùng `BroadcastChannel` / `SharedWorker` để mọi tab dùng chung đúng 1 kết nối Polling.',
      },
      {
        title: 'Bão cảnh báo `504 Gateway Timeout` do lệch cấu hình Proxy',
        scenario: 'Lập trình viên đặt thời gian treo Long-polling phía Node.js là 90 giây, nhưng Nginx phía trước giữ mặc định `proxy_read_timeout 60s`.',
        impact: 'Mỗi phút hệ thống sinh ra hàng nghìn mã lỗi `504` tràn ngập Grafana/Sentry, kích hoạt báo động On-call liên tục dù thực chất không có sự cố nghiệp vụ nào.',
        mitigation: 'Chủ động trả `204 No Content` từ App Server ở giây thứ 25–30 — luôn nhỏ hơn timeout của mọi lớp Proxy/CDN phía trước ít nhất gấp đôi.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Làm màn hình chờ thanh toán QR VietQR',
        junior: 'Viết `setInterval(() => fetch("/status"), 500)` bắn 2 lần/giây vô thời hạn, kể cả khi người dùng đã tắt modal hoặc để quên máy qua đêm 8 tiếng.',
        senior: 'Dùng Long-polling (hoặc Adaptive Polling) có giới hạn sống bằng hạn mã QR (10–15 phút), gắn `AbortController` khi đóng modal, giảm tần suất khi `document.visibilityState === "hidden"` và trả `204` ở giây thứ 25.',
      },
      {
        topic: 'Xử lý Proxy / Load Balancer timeout',
        junior: 'Để Server treo kết nối vô thời hạn tới khi có sự kiện, hoặc tăng timeout Nginx lên 3600 giây để "né" lỗi 504.',
        senior: 'Giữ Nginx `proxy_read_timeout 60s` sạch sẽ và cho App Server chủ động xả `204 No Content` ở giây 25–30 để vòng đời kết nối gọn gàng, dễ giám sát và không giữ zombie socket.',
      },
      {
        topic: 'Xử lý khe hở mất tin khi Client đang mở lại kết nối',
        junior: 'Server chỉ dùng `EventEmitter.once()` trong RAM; tin nhắn nào rơi đúng lúc Client chưa kịp gửi request tiếp theo thì bị mất luôn.',
        senior: 'Bắt buộc đính kèm `since` cursor (ID sự kiện hoặc timestamp tăng đơn điệu) trên mỗi request; Server luôn kiểm tra kho lưu trữ/buffer trước, nếu đã có tin mới hơn `since` thì trả về ngay không cần chờ.',
      },
      {
        topic: 'Chọn công nghệ cho tính năng cập nhật chậm (dashboard 30 giây/lần)',
        junior: 'Lập tức dựng cụm WebSocket + Redis Pub/Sub phức tạp vì nghe nói "Polling đã lỗi thời".',
        senior: 'Chủ động chọn **Short Polling mỗi 30 giây kết hợp `ETag` + CDN/Redis cache** — hoàn toàn stateless, chịu tải hàng trăm nghìn user với chi phí vận hành gần như bằng 0.',
      },
    ],
    myths: [
      {
        myth: 'Polling là kỹ thuật cổ lỗ sĩ, tuyệt đối không bao giờ nên dùng trong dự án hiện đại.',
        truth:
          'Sai hoàn toàn! Nếu bài toán chỉ cần cập nhật mỗi 15–60 giây (đếm thông báo, theo dõi job xuất file Excel, dashboard doanh thu), **Short/Adaptive Polling kết hợp `ETag`/`304 Not Modified`** lại vượt trội về độ đơn giản, khả năng cache ở CDN và độ ổn định so với WebSocket.',
      },
      {
        myth: 'Long-polling luôn tiết kiệm băng thông hơn Short Polling trong mọi tình huống.',
        truth:
          'Long-polling chỉ tiết kiệm mạnh khi **tần suất sự kiện thưa** (vài chục giây mới có 1 sự kiện). Nếu dữ liệu chảy dồn dập 5–20 tin/giây (như livestream đông người hay bảng giá chứng khoán), Long-polling phải đóng/mở HTTP request 20 lần/giây kèm hàng trăm byte Header mỗi lần — lúc này **SSE hoặc WebSocket** mới là lựa chọn đúng.',
      },
      {
        myth: 'Cứ tăng `proxy_read_timeout` trên Nginx lên thật lớn (ví dụ 10 phút) là Long-polling chạy mãi không bao giờ đứt.',
        truth:
          'Ngoài Nginx của bạn còn hàng loạt thiết bị trung gian bạn không kiểm soát được: Router Wi-Fi gia đình, NAT của nhà mạng 4G Viettel/VNPT, Firewall công ty hay Cloudflare CDN. Rất nhiều thiết bị NAT tự xóa kết nối TCP im lặng sau 60–90 giây! Do đó chu kỳ 25–30 giây của App Server là con số an toàn nhất.',
      },
      {
        myth: 'Dùng Long-polling thì chắc chắn không bao giờ bị sót tin nhắn.',
        truth:
          'Không hề tự động! Nếu bạn không lưu lịch sử sự kiện ngắn hạn (hoặc query DB) và không gửi tham số mốc `?since=lastEventId`, mọi sự kiện xảy ra trong khoảng 30–100 ms giữa hai vòng Long-polling đều sẽ bị bỏ sót.',
      },
    ],
    references: [
      { label: 'RFC 6202 — Known Issues and Best Practices for HTTP Long Polling', url: 'https://datatracker.ietf.org/doc/html/rfc6202' },
      { label: 'MDN — Fetch API & AbortController', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController' },
      { label: 'MDN — Page Visibility API (Tiết kiệm tải khi ẩn tab)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API' },
      { label: 'Nginx Documentation — proxy_read_timeout & Keepalive', url: 'https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_read_timeout' },
    ],
  },
  realWorld: [
    {
      app: 'VNPay / MoMo / VietQR Checkout',
      tag: 'Thanh toán tức thì',
      title: 'Màn hình quét mã QR biết ngay bạn vừa chuyển khoản thành công bằng cách nào?',
      story:
        'Trên hầu hết cổng thanh toán web tại Việt Nam (VNPay, MoMo, VietQR của các ngân hàng), mã QR chỉ sống 10–15 phút và cả phiên giao dịch chỉ có duy nhất 1 lần đổi trạng thái từ `PENDING` sang `PAID`. Trình duyệt chạy một vòng Adaptive Polling (hoặc Long-polling 25s) có giới hạn thời gian rõ ràng. Ngay khi ngân hàng bắn Webhook sang Backend cập nhật DB thành `PAID`, vòng lặp nhận kết quả trong tích tắc và tự chuyển sang trang "Thanh toán thành công".',
      takeaway: 'Với màn hình tuổi thọ ngắn (1–15 phút) và ít sự kiện, Polling có kiểm soát hoặc Long-polling đạt độ tin cậy gần 100% vì không bao giờ bị tường lửa ngân hàng hay mạng công ty chặn.',
    },
    {
      app: 'Socket.IO & Facebook Chat đời đầu',
      tag: 'Fallback xuyên tường lửa',
      title: 'Tại sao thư viện real-time phổ biến nhất thế giới vẫn bắt đầu bằng HTTP Long-polling?',
      story:
        'Rất nhiều mạng nội bộ ngân hàng, bệnh viện hoặc Wi-Fi khách sạn cấu hình proxy cũ chặn gói nâng cấp WebSocket (`Upgrade: websocket`). Vì vậy, Engine.IO (lõi của Socket.IO) thiết kế chiến lược mặc định: khởi động kết nối ngay lập tức bằng **HTTP Long-polling** để đảm bảo người dùng nhắn tin được sau ~100 ms, sau đó mới thử nâng cấp ngầm lên WebSocket — nếu tường lửa chặn thì kết nối Long-polling vẫn chạy mượt không hề đứt đoạn.',
      takeaway: 'Ngay cả trong kỷ nguyên WebSocket, Long-polling vẫn là "chiếc dù dự phòng" bất khả chiến bại khi phải đi qua môi trường mạng khắc nghiệt.',
    },
    {
      app: 'Shopee Seller Centre / Haravan ERP',
      tag: 'Tác vụ nền (Async Job)',
      title: 'Theo dõi tiến trình xuất báo cáo đối soát 500.000 đơn hàng bằng `202 Accepted` + Adaptive Polling',
      story:
        'Khi chủ shop bấm "Xuất Excel doanh thu quý", việc truy vấn 500.000 dòng mất 45–120 giây nên không thể giữ 1 HTTP request đồng bộ. Backend trả ngay `202 Accepted` kèm `jobId` và đẩy việc vào hàng đợi Worker. Frontend dùng Adaptive Polling giãn chu kỳ (`2s → 3s → 5s → 8s`) kèm header `If-None-Match` (`ETag`): nếu phần trăm tiến độ chưa đổi, Server trả `304 Not Modified` nhẹ tênh; xong 100% thì hiện nút tải file.',
      takeaway: 'Không phải cái gì "chờ tiến độ" cũng cần WebSocket — Adaptive Polling + `ETag` cực kỳ gọn nhẹ, dễ cache và chịu tải rất tốt.',
    },
  ],
  lab: {
    summary: 'Mở **Realtime Simulator** ở Tab ④ để so sánh trực quan số lượng request thừa giữa Short Polling và Long-polling, sau đó tự tay đo thời gian giữ kết nối, mô phỏng lỗi timeout Proxy và kiểm chứng cơ chế `ETag`/`304` bằng `curl.exe` trên Windows PowerShell.',
    tools: ['Realtime Simulator', 'Windows PowerShell', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Quan sát định lượng trên Realtime Simulator',
        instruction: 'Ở khu vực **Realtime Simulator**, chọn chế độ **Short Polling** và để chạy khoảng 15 giây mà chưa bấm phát sự kiện — hãy đếm số request rỗng đã bắn đi. Tiếp theo, chuyển sang **Long-polling**, quan sát đường kết nối nằm yên ở trạng thái chờ và bấm phát sự kiện để thấy độ trễ phản hồi gần như tức thì.',
      },
      {
        title: 'Bước 2: Mô phỏng Server giữ (treo) kết nối Long-polling 5 giây bằng `curl.exe`',
        instruction: 'Mở Windows PowerShell và chạy lệnh `curl.exe` gọi endpoint `/delay/5` (Server cố tình giữ kết nối 5 giây mới trả `200 OK`, giống hệt Long-polling chờ sự kiện). Chú ý luôn gõ `curl.exe` thay vì `curl` trên PowerShell.',
        command: 'curl.exe -i -w "\\nTotal time: %{time_total}s\\n" https://httpbin.org/delay/5',
        expectedOutput: 'HTTP/2 200 \r\ndate: Wed, 23 Dec 2026 15:40:05 GMT\r\ncontent-type: application/json\r\n\r\n{\n  "url": "https://httpbin.org/delay/5"\n}\nTotal time: 5.241s',
        tip: 'Bạn sẽ thấy terminal đứng yên khoảng 5 giây — trong suốt 5 giây đó KHÔNG có thêm gói request nào được gửi đi!',
      },
      {
        title: 'Bước 3: Mô phỏng lỗi Proxy cắt ngang sớm hơn Server (`--max-time 3`)',
        instruction: 'Giả sử Nginx/Proxy chỉ cho chờ tối đa 3 giây (`--max-time 3`), trong khi App Server giữ kết nối tới 5 giây. Chạy lệnh dưới để thấy kết nối bị cắt ngang ra sao.',
        command: 'curl.exe -i --max-time 3 https://httpbin.org/delay/5',
        expectedOutput: 'curl: (28) Operation timed out after 3008 milliseconds with 0 bytes received',
        tip: 'Đây chính là nguyên nhân gây ra bão lỗi `504 Gateway Timeout` khi timeout của App Server lớn hơn timeout của Nginx!',
      },
      {
        title: 'Bước 4: Kiểm chứng `ETag` & `304 Not Modified` giúp giảm băng thông khi Polling',
        instruction: 'Khi bắt buộc dùng Short/Adaptive Polling, gửi kèm header `If-None-Match` để Server chỉ trả về `304 Not Modified` (0 byte body) nếu dữ liệu chưa có gì thay đổi.',
        command: 'curl.exe -i -H "If-None-Match: \\"order-v1\\"" https://httpbin.org/etag/order-v1',
        expectedOutput: 'HTTP/2 304 \r\ndate: Wed, 23 Dec 2026 15:41:12 GMT\r\netag: "order-v1"\r\ncontent-length: 0',
        tip: 'Nhìn mã `304` và `content-length: 0` — trình duyệt giữ nguyên dữ liệu cũ, không phải tải và parse lại JSON nặng nữa.',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong Long-polling, thời gian timeout phía App Server (ví dụ 25s) luôn phải nhỏ hơn timeout của Load Balancer/Nginx (ví dụ 60s)?',
      'Nếu người dùng mở cùng lúc 8 tab trình duyệt cùng chạy Long-polling trên HTTP/1.1 vào cùng 1 domain, hiện tượng gì sẽ xảy ra với tab thứ 7 và thứ 8? Sửa thế nào?',
      'Điều gì xảy ra nếu sự kiện `#106` phát sinh trong đúng 40 ms khi Client vừa nhận xong `#105` và đang trên đường mở lại kết nối Long-polling?',
      'Trong trường hợp dữ liệu thay đổi liên tục 15 lần/giây, Long-polling có còn tiết kiệm hơn Short Polling không? Vì sao?',
    ],
  },
  quiz: [
    {
      id: 'm5-01-q1',
      kind: 'single',
      prompt: 'Nhược điểm lớn nhất của Short Polling với chu kỳ ngắn (1–2 giây) ở quy mô hàng chục nghìn người dùng là gì?',
      options: [
        'Phát sinh liên tục các request rỗng, lãng phí CPU, HTTP Header và tải Server/Database',
        'Mỗi vòng lặp phải thiết lập lại bắt tay TLS mới hoàn toàn vì trình duyệt không tái sử dụng kết nối',
        'Bắt buộc mở nhiều kết nối TCP độc lập song song nên lập tức cạn sạch giới hạn 6 kết nối/tab',
        'Trình duyệt tự động chặn Cookie xác thực và Header tùy biến khi gọi bằng `setInterval`',
      ],
      correctIndex: 0,
      explanation: 'Dù không có dữ liệu mới, Short Polling vẫn bắn hàng chục nghìn request/giây khiến Server tốn CPU xác thực, phân tích Header và truy vấn lặp lại. Short Polling vẫn chạy bình thường qua HTTPS và gửi Cookie đầy đủ.',
    },
    {
      id: 'm5-01-q2',
      kind: 'single',
      prompt: 'Trong kỹ thuật Long-polling, Server làm gì khi nhận được request từ Client nhưng chưa có sự kiện mới?',
      options: [
        'Trả ngay mã `204 No Content` kèm header `Retry-After` để Client tự mở lại sau mỗi 25 giây',
        'Giữ kết nối HTTP ở trạng thái chờ đến khi có sự kiện mới hoặc chạm ngưỡng timeout',
        'Chủ động mở một kết nối TCP ngược từ Backend xuyên qua Router NAT để đẩy dữ liệu về trình duyệt',
        'Giữ mở kết nối bằng cách nâng cấp giao thức sang HTTP/2 Push hoặc chuyển ngầm sang UDP',
      ],
      correctIndex: 1,
      explanation: 'Bản chất của Long-polling là Server giữ request ở trạng thái chờ (pending) thay vì phản hồi rỗng ngay lập tức. Server không thể tự mở kết nối ngược qua NAT và cũng không đổi sang UDP.',
    },
    {
      id: 'm5-01-q3',
      kind: 'incident',
      context: 'Đội Backend cấu hình Long-polling treo kết nối tối đa 90 giây trên Node.js. Tuy nhiên, Nginx Reverse Proxy đặt phía trước đang để mặc định `proxy_read_timeout 60s`. Sau khi deploy lên production, Dashboard giám sát đỏ rực vì hàng nghìn lỗi `504 Gateway Timeout` mỗi phút.',
      prompt: 'Cách xử lý chuẩn xác nhất để khắc phục sự cố này là gì?',
      options: [
        'Đặt `proxy_read_timeout 0` trên Nginx để vô hiệu hóa giới hạn chờ, cho phép giữ socket mở không giới hạn',
        'Chuyển sang Short Polling chu kỳ 1 giây kèm cache Redis để không request nào tồn tại quá 60 giây',
        'Giảm timeout App Server xuống 25–30s và trả `204 No Content` trước khi Nginx cắt ngang',
        'Giữ nguyên timeout 90s ở Node.js nhưng bắt mã lỗi 504 ở Frontend để tự gọi lại tức thì',
      ],
      correctIndex: 2,
      explanation: 'App Server phải luôn chủ động đóng vòng Long-polling sớm hơn mọi lớp Proxy/CDN phía trước bằng `204 No Content`. Tắt timeout trên Nginx sẽ gây tích tụ zombie socket, còn ẩn lỗi ở Frontend không hề giải quyết được bão 5xx trên hệ thống giám sát.',
    },
    {
      id: 'm5-01-q4',
      kind: 'single',
      prompt: 'Vì sao Client trong Long-polling bắt buộc phải đính kèm tham số mốc dữ liệu như `?since=104` ở mỗi lần mở lại request?',
      options: [
        'Để Nginx Reverse Proxy nhận diện cùng một phiên chờ và định tuyến lại đúng App Server ban đầu',
        'Để trình duyệt so sánh `ETag` cục bộ và tự động đọc từ Disk Cache thay vì gọi lại Server',
        'Để Server phân biệt các tab đang mở song song và tránh chạm ngưỡng 6 kết nối của HTTP/1.1',
        'Để Server trả bù các sự kiện phát sinh trong khe hở giữa hai lần đóng và mở request',
      ],
      correctIndex: 3,
      explanation: 'Giữa thời điểm nhận phản hồi cũ và gửi request Long-polling mới luôn có khe hở thời gian ngắn; tham số `since` (cursor) giúp Server kiểm tra và trả bù mọi sự kiện phát sinh trong khe hở đó, đảm bảo không sót tin.',
    },
    {
      id: 'm5-01-q5',
      kind: 'single',
      prompt: 'Vì sao khi 50.000 kết nối Long-polling kết thúc cùng một lúc (ví dụ sau một đợt broadcast Flash Sale), ta cần thêm **Random Jitter** phía Client trước khi gọi lại?',
      options: [
        'Để phân bổ đều các kết nối mới sang nhiều địa chỉ IP DNS khác nhau của cụm CDN trên toàn cầu',
        'Để trình duyệt đủ thời gian giải phóng bộ nhớ RAM và đóng hoàn toàn kết nối TCP cũ trước',
        'Để giãn đều thời điểm gọi lại, tránh bão Thundering Herd đánh sập hạ tầng cùng lúc',
        'Để tránh kích hoạt cơ chế chặn CORS Preflight khi nhiều request giống hệt nhau bắn liên tiếp',
      ],
      correctIndex: 2,
      explanation: 'Random Jitter (trễ ngẫu nhiên một khoảng nhỏ) giúp san phẳng đỉnh tải (spike), ngăn chặn hàng chục nghìn request tái kết nối dội vào Server trong cùng một mili-giây.',
    },
    {
      id: 'm5-01-q6',
      kind: 'incident',
      context: 'Một hệ thống ERP viết bằng PHP-FPM (cấu hình tối đa 100 worker tiến trình đồng bộ) vừa bổ sung tính năng Long-polling chờ duyệt hóa đơn (mỗi request giữ 25 giây). Vừa đưa lên vận hành buổi sáng với 120 kế toán đăng nhập, toàn bộ trang web bao gồm cả trang chủ và đăng nhập đều bị treo cứng không truy cập được, dù CPU Server chỉ ở mức 3%!',
      prompt: 'Nguyên nhân gốc rễ của sự cố này là gì?',
      options: [
        'Các kết nối Long-polling giữ chặt toàn bộ 100 worker đồng bộ, chặn mọi request khác',
        'Cơ sở dữ liệu bị khóa bảng toàn cục (table lock) do 120 kết nối cùng đọc trạng thái hóa đơn một lúc',
        'Trình duyệt vượt giới hạn 6 kết nối HTTP/1.1 trên mỗi domain nên chặn toàn bộ trang chủ tải về',
        'Nginx hết bộ đệm ghi log truy cập khi có hơn 100 kết nối HTTPS mở song song trên cổng 443',
      ],
      correctIndex: 0,
      explanation: 'Long-polling giữ kết nối rảnh rất lâu nên tuyệt đối không phù hợp với mô hình Blocking Process/Thread Pool giới hạn như PHP-FPM cổ điển. Cần tách endpoint Long-polling sang một service bất đồng bộ (Node.js, Go, Netty hoặc Swoole/RoadRunner).',
    },
  ],
  interview: [
    {
      question: 'Trên HTTP/1.1, điều gì xảy ra nếu người dùng mở 7 tab của cùng một web app và mỗi tab đều chạy 1 kết nối Long-polling?',
      answer:
        'Trình duyệt giới hạn tối đa **6 kết nối TCP đồng thời trên mỗi origin (domain)** với HTTP/1.1. Nếu 6 tab đầu chiếm sạch 6 kết nối cho Long-polling đang treo 25–30 giây, tab thứ 7 (và mọi request API/tải ảnh khác trên cùng domain) sẽ bị **treo cứng chờ slot TCP**! Cách khắc phục chuẩn: (1) bật **HTTP/2** để ghép hàng trăm luồng song song trên duy nhất 1 kết nối TCP, và/hoặc (2) dùng `BroadcastChannel` hoặc `SharedWorker` để mọi tab dùng chung đúng 1 kết nối Polling duy nhất.',
    },
    {
      question: 'Làm sao thiết kế Long-polling đảm bảo KHÔNG BAO GIỜ bị mất sự kiện trong khoảng thời gian Client vừa nhận response cũ và đang mở lại request mới?',
      answer:
        'Tuyệt đối không chỉ dựa vào cơ chế Pub/Sub trong RAM thuần túy. Mọi sự kiện phải được gán một **ID hoặc timestamp tăng đơn điệu** và lưu vào một vùng đệm ngắn hạn (Redis Streams / Sorted Set) hoặc Database. Khi Client gửi `GET /events?since=104`, Server **luôn kiểm tra kho đệm trước**: nếu đã tồn tại sự kiện có `id > 104` thì trả về ngay lập tức (`200 OK`), ngược lại mới đăng ký listener và treo kết nối tối đa 25 giây.',
    },
    {
      question: 'Trong phỏng vấn System Design, khi nào bạn chọn Short Polling, khi nào chọn Long-polling, và khi nào nhảy thẳng lên SSE hoặc WebSocket?',
      answer:
        'Tôi phân loại theo **tần suất sự kiện, chiều giao tiếp và yêu cầu độ trễ**: (1) Cập nhật chậm mỗi 15–60s (dashboard, tiến độ xuất Excel) → **Short/Adaptive Polling + `ETag`** vì stateless, dễ cache CDN và rẻ nhất; (2) Cần độ trễ dưới 1s, ít sự kiện nhưng phải vượt mọi tường lửa nghiêm ngặt → **Long-polling**; (3) Server đẩy liên tục 1 chiều (AI token streaming, bảng giá, thông báo) → **SSE trên HTTP/2**; (4) Giao tiếp 2 chiều tần suất cao hoặc cần nhị phân (Chat, Game, Figma) → **WebSocket**.',
    },
  ],
  deliverable: {
    title: 'Thiết kế cơ chế cập nhật trạng thái "Xuất báo cáo Excel 500.000 dòng" bằng Polling có kiểm soát',
    brief:
      'Một hệ thống ERP cho phép kế toán bấm xuất báo cáo 500.000 dòng (mất từ 5 giây đến 3 phút mới xong). Hãy thiết kế luồng API bằng Adaptive Polling hoặc Long-polling gồm:\n1) Endpoint khởi tạo job và mã HTTP/Headers trả về chuẩn REST\n2) Endpoint kiểm tra trạng thái kèm chiến lược tần suất / timeout / `ETag` để không đánh sập Server\n3) Cơ chế bảo vệ phía Client & Server khi người dùng ẩn tab, đóng trình duyệt hoặc mạng chập chờn.',
    rubric: [
      '25% Thiết kế đúng luồng bất đồng bộ: `POST /api/reports/exports` đẩy vào hàng đợi và trả ngay `202 Accepted` kèm `jobId`, `Location` và `Retry-After`',
      '25% Chiến lược Polling giãn dần (Adaptive Polling: 2s → 3s → 5s → tối đa 10s) hoặc Long-polling timeout 25s (< Nginx 60s) kèm `ETag` / `304 Not Modified`',
      '25% Bảo vệ phía Client: gắn `AbortController` khi đóng modal/đổi trang, giảm tần suất khi `visibilityState === "hidden"`, Exponential Backoff + Jitter khi gặp lỗi mạng',
      '25% Bảo vệ phía Server: giới hạn tổng thời gian chờ (ví dụ 5 phút), rate-limit theo user, tách worker xuất file khỏi API thread',
    ],
    sampleSolution:
      '- **1) Khởi tạo Job bất đồng bộ:**\n  `POST /api/reports/exports` ghi bản ghi job vào DB, đẩy message vào Queue (RabbitMQ/SQS/BullMQ) và trả ngay:\n  `HTTP/2 202 Accepted`\n  `Location: /api/reports/exports/exp_882`\n  `Retry-After: 2`\n  Body: `{ "jobId": "exp_882", "status": "PENDING", "progress": 0 }`\n- **2) Kiểm tra tiến độ (Adaptive Polling + ETag):**\n  Client gọi `GET /api/reports/exports/exp_882` kèm `If-None-Match: "exp_882-p20"`. Tần suất giãn dần `2s → 3s → 5s → tối đa 10s` (phù hợp tác vụ dài 1–3 phút). Nếu tiến độ chưa đổi, Server đọc nhanh từ Redis cache và trả `304 Not Modified` (0 byte body). Khi `status === "COMPLETED"`, trả kèm pre-signed S3 URL để tải file trực tiếp từ Object Storage.\n- **3) Bảo vệ Client & Server:**\n  Client dùng `AbortController` hủy fetch ngay khi đóng modal; lắng nghe `visibilitychange` để tạm giãn lên 20s khi tab bị ẩn; áp dụng Exponential Backoff + Random Jitter khi gặp `502`/`503` và tự dừng sau tối đa 5 phút (hiện nút "Kiểm tra lại"). Phía Server áp dụng Rate Limit (tối đa 1 req/giây/user) và chạy worker xuất Excel trên cụm tiến trình riêng.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Khi nào bạn cố tình chọn Short Polling (mỗi 30 giây) thay vì Long-polling hay WebSocket dù cả team đều thông thạo WebSocket?',
      expectedPoints:
        'Khi bài toán không đòi hỏi độ trễ dưới 1 giây (ví dụ: đếm thông báo chưa đọc, dashboard doanh thu theo phút, tiến độ xuất báo cáo nền). Short Polling + `ETag` hoàn toàn **stateless**, tận dụng tối đa CDN/Redis cache, dễ scale ngang sau mọi Load Balancer, không cần quản lý Heartbeat/Sticky Session/Message Bus và chi phí vận hành gần như bằng 0.',
    },
    {
      role: 'Security Lead',
      question: 'Kẻ tấn công có thể lợi dụng endpoint Long-polling `GET /api/events` để đánh sập hệ thống (DoS) dễ hơn API thường như thế nào? Bạn phòng thủ ra sao?',
      expectedPoints:
        'Vì Long-polling giữ kết nối mở suốt 25–30 giây, kẻ tấn công chỉ cần mở vài nghìn kết nối song song từ botnet là làm cạn File Descriptor (`ulimit`), RAM hoặc slot kết nối của Proxy (tấn công kiểu Slowloris / Connection Exhaustion) mà không tốn nhiều băng thông! Phòng thủ: bắt buộc xác thực JWT/Session ngay trước khi treo request, giới hạn số kết nối đồng thời tối đa trên mỗi `userId` và IP (ví dụ tối đa 5 kết nối/user tại Nginx `limit_conn`), và ép timeout cứng 25–30s ở tầng Edge.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Nếu một sự kiện Flash Sale lớn khiến 30.000 Client Long-polling nhận phản hồi cùng lúc và lập tức gọi lại Server, bạn làm thế nào để API Gateway không bị nghẽn cổ chai?',
      expectedPoints:
        'Kết hợp 4 lớp phòng vệ: (1) Bật **HTTP/2** để Client tái sử dụng kết nối TCP/TLS có sẵn, tránh bão TLS Handshake; (2) Thêm **Random Jitter** (200–2000 ms) phía Client sau các sự kiện broadcast lớn; (3) Tách nhóm endpoint Long-polling ra cụm Edge Gateway riêng (Bulkhead pattern) để không ảnh hưởng tới API đặt hàng/thanh toán cốt lõi; (4) Theo dõi sát metric số kết nối đang mở (`active_connections`) và độ trễ P99 để auto-scale trước giờ G.',
    },
  ],
};

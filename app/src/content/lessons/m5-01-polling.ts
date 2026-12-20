import type { Lesson } from '../../types';

export const m5_01_polling: Lesson = {
  slug: 'm5-01-polling',
  module: 5,
  order: 1,
  code: '5.1',
  title: 'Polling & Long-polling',
  subtitle: 'Hiểu vì sao Short Polling làm quá tải Server bằng hàng triệu request rỗng, và cách Long-polling giữ kết nối chờ sự kiện ngay trên HTTP thuần.',
  minutes: 15,
  level: 'beginner',
  simulator: 'realtime-compare',
  outcomes: [
    'Giải thích giới hạn của mô hình Request/Response truyền thống khi cần cập nhật dữ liệu tức thì',
    'So sánh định lượng băng thông, độ trễ và tải Server giữa Short Polling và Long-polling',
    'Hiểu vòng đời giữ kết nối, timeout (204/304) và cơ chế mở lại request của Long-polling',
    'Nhận diện các cạm bẫy production: Thundering Herd, cạn kiệt Thread/Connection và proxy timeout',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Trình duyệt', sublabel: 'setInterval / fetch', x: 160, y: 220 },
    { id: 'lb', kind: 'lb', label: 'Reverse Proxy', sublabel: 'Nginx (timeout 60s)', x: 460, y: 220 },
    { id: 'server', kind: 'server', label: 'API Server', sublabel: 'Quản lý chờ sự kiện', x: 760, y: 150 },
    { id: 'db', kind: 'db', label: 'Event / DB', sublabel: 'Trạng thái đơn hàng', x: 760, y: 330 },
  ],
  edges: [
    { from: 'client', to: 'lb', label: 'HTTP GET' },
    { from: 'lb', to: 'server', label: 'Forward' },
    { from: 'server', to: 'db', label: 'Kiểm tra / Lắng nghe' },
  ],
  steps: [
    {
      title: 'Vấn đề: HTTP truyền thống bắt Client phải tự đi hỏi mới có tin mới',
      shortTitle: 'HTTP kéo Pull',
      phase: 'problem',
      body: 'Trong HTTP chuẩn, Server **không thể tự ý gọi** xuống trình duyệt khi có tin nhắn mới hay khi tài xế Grab vừa nhận đơn. Người dùng buộc phải bấm F5 mới thấy thay đổi — trải nghiệm cực kỳ tệ với app thời gian thực.',
      visibleNodes: ['client', 'server', 'db'],
      highlight: ['client'],
      packets: [
        { from: 'db', to: 'server', type: 'event', label: 'Đơn #99 đã có tài xế!' },
        { from: 'server', to: 'client', type: 'lost', label: 'Không tự đẩy xuống được' },
      ],
      metrics: { 'Chủ động gửi': 'Chỉ Client', 'Trải nghiệm': 'Phải tự bấm F5' },
    },
    {
      title: 'Giải pháp thô sơ: Short Polling — cứ 2 giây hỏi Server một lần!',
      shortTitle: 'Short Polling',
      phase: 'problem',
      body: 'Trình duyệt dùng `setInterval` gọi `GET /orders/99` mỗi 2 giây. Nếu đơn hàng mất 3 phút mới đổi trạng thái, **89/90 request trả về dữ liệu rỗng giống hệt nhau** — vừa tốn pin, vừa đốt CPU và băng thông header HTTP.',
      callouts: [
        {
          kind: 'myth',
          title: 'Chi phí ẩn của 100.000 người dùng',
          text: '100.000 người × 0,5 req/giây = **50.000 QPS liên tục** dù chẳng có ai nhắn tin hay đổi trạng thái gì!',
        },
      ],
      visibleNodes: ['client', 'lb', 'server', 'db'],
      highlight: ['client', 'server'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /orders/99 (giây thứ 2)' },
        { from: 'lb', to: 'server', type: 'request', label: 'Có gì mới không?' },
        { from: 'server', to: 'db', type: 'request', label: 'SELECT status...' },
        { from: 'server', to: 'client', type: 'response', label: '200 OK { changed: false }' },
      ],
      metrics: { 'Request thừa': '≈ 98%', 'Độ trễ trung bình': '1 – 2 giây' },
    },
    {
      title: 'Nâng cấp: Long-polling — hỏi một lần rồi "ngồi chờ" tại Server',
      shortTitle: 'Giữ kết nối',
      phase: 'setup',
      body: 'Thay vì trả về rỗng ngay, Server **treo (hold) HTTP request lại** tối đa 25–30 giây. Kết nối TCP vẫn mở yên lặng, không hề tốn thêm request nào trong lúc chờ đợi.',
      visibleNodes: ['client', 'lb', 'server', 'db'],
      highlight: ['server'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /events?since=104 (chờ 30s)' },
        { from: 'lb', to: 'server', type: 'request', label: 'Hold request trong bộ nhớ' },
      ],
      metrics: { 'Trạng thái HTTP': 'Đang chờ (Pending)', 'Header lặp lại': '0 byte/giây' },
    },
    {
      title: 'Sự kiện xảy ra → Server trả dữ liệu NGAY LẬP TỨC!',
      shortTitle: 'Trả tức thì',
      phase: 'solution',
      body: 'Ngay giây thứ 11 khi tài xế nhận đơn, `Event / DB` báo cho API Server. Server lập tức xả kết nối đang treo, trả về `200 OK` kèm sự kiện mới. Độ trễ giảm xuống gần như **0 ms** (chỉ bằng 1 lần truyền mạng)!',
      visibleNodes: ['client', 'lb', 'server', 'db'],
      highlight: ['db', 'server', 'client'],
      packets: [
        { from: 'db', to: 'server', type: 'event', label: 'DriverAssigned (#99)' },
        { from: 'server', to: 'lb', type: 'response', label: '200 OK (DriverAssigned)' },
        { from: 'lb', to: 'client', type: 'response', label: 'Cập nhật UI ngay!' },
      ],
      metrics: { 'Độ trễ': 'Gần tức thì (~30 ms)', 'Request rỗng': 'Giảm > 90%' },
    },
    {
      title: 'Hết giờ chờ (Timeout) & Vòng lặp kết nối lại',
      shortTitle: 'Timeout & Loop',
      phase: 'solution',
      body: 'Nếu quá 30 giây vẫn chưa có tin mới, Server chủ động trả `204 No Content` (trước khi Nginx cắt ngang bằng lỗi `504 Gateway Timeout`). Nhận xong dữ liệu hoặc `204`, Client **lập tức mở request Long-polling mới** kèm mốc `since=105`.',
      visibleNodes: ['client', 'lb', 'server'],
      highlight: ['lb', 'client'],
      packets: [
        { from: 'server', to: 'lb', type: 'response', label: '204 No Content (hết 30s)' },
        { from: 'lb', to: 'client', type: 'response', label: '204 No Content' },
        { from: 'client', to: 'lb', type: 'request', label: 'GET /events?since=105 (mở lại)' },
      ],
      metrics: { 'Timeout Server': '25 – 30s', 'Timeout Proxy': '60s (luôn lớn hơn)' },
    },
    {
      title: 'Tóm tắt: Khi nào nên dừng ở Polling / Long-polling?',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Polling chạy qua HTTP thuần nên **vượt mọi tường lửa doanh nghiệp** và triển khai cực nhanh. Short Polling hợp cho dashboard cập nhật chậm (30–60 giây/lần); Long-polling từng là xương sống của chat đời đầu và làm phương án dự phòng (fallback) khi WebSocket bị chặn.',
      visibleNodes: ['client', 'lb', 'server', 'db'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Long-poll ổn định qua HTTP' },
        { from: 'server', to: 'client', type: 'response', label: 'Hoạt động mọi mạng / proxy' },
      ],
      metrics: { 'Thử so sánh': 'Tab ④ Realtime Simulator' },
    },
  ],
  theory: {
    intro:
      'Trước khi WebSocket và SSE phổ biến, toàn bộ ứng dụng web thời gian thực (Gmail, Facebook Chat đời đầu) đều phải "bẻ cong" giao thức HTTP Request/Response bằng kỹ thuật Polling và Long-polling.',
    beginnerAnalogy: {
      headline: 'Short Polling giống "hỏi shipper liên tục mỗi 2 phút", còn Long-polling giống "dặn lễ tân khi nào có hàng thì gọi ngay"!',
      story:
        '- **Short Polling:** Bạn đặt trà sữa ShopeeFood rồi cứ 2 phút lại gọi điện cho quán hỏi *"Xong chưa anh?"* — *"Chưa em!"*. Bạn gọi 15 cuộc điện thoại, cả bạn lẫn chủ quán đều mệt lử vì nghe máy trả lời *"Chưa"*!\n- **Long-polling:** Bạn gọi điện một lần và bảo *"Em giữ máy chờ đây, khi nào làm xong anh nói luôn nhé"*. Suốt 10 phút quán yên tâm pha chế, vừa đóng nắp cốc xong quán nói *"Xong rồi!"* là bạn biết ngay trong tích tắc.\n- **Timeout & gọi lại:** Vì nhà mạng tự ngắt cuộc gọi nếu giữ máy quá 30 phút, tới phút 25 quán bảo *"Vẫn chưa có đâu, tắt máy gọi lại cho đỡ đứt sóng nhé"* → bạn bấm gọi lại ngay một cuộc mới.',
      mapping: [
        { realLife: 'Gọi điện mỗi 2 phút hỏi "Xong chưa?"', techConcept: 'Short Polling (`setInterval`)', meaning: 'Đơn giản nhưng tạo lượng lớn request vô nghĩa và tăng độ trễ.' },
        { realLife: 'Giữ máy chờ cho tới khi quán báo xong', techConcept: 'Long-polling (Held HTTP Request)', meaning: 'Server giữ kết nối mở và chỉ phản hồi khi có sự kiện mới.' },
        { realLife: 'Chủ động ngắt máy ở phút 25 rồi gọi lại', techConcept: 'Heartbeat / `204 No Content` Timeout', meaning: 'Tránh bị Proxy/NAT cắt ngang bất ngờ gây lỗi `504 Gateway Timeout`.' },
        { realLife: 'Nhắc lại "lần trước em nhận tới đơn #104"', techConcept: 'Cursor / `since=104`', meaning: 'Đảm bảo không bỏ sót tin nhắn phát sinh trong vài mili-giây lúc mở lại kết nối.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh định lượng: Short Polling vs Long-polling',
        paragraphs: [
          'Giả sử hệ thống có **10.000 người dùng** đang mở màn hình chờ kết quả thanh toán QR (trung bình 60 giây mới có 1 sự kiện thanh toán thành công):',
        ],
        table: {
          headers: ['Tiêu chí', 'Short Polling (mỗi 2 giây)', 'Long-polling (timeout 30 giây)'],
          rows: [
            ['Tổng Request / phút', '**300.000 request/phút** (5.000 QPS)', '**≈ 20.000 – 30.000 request/phút** (giảm ~10×)'],
            ['Độ trễ nhận tin', 'Trung bình 1 giây (tối đa 2 giây)', '**Gần tức thì** (chỉ bằng 1 nửa RTT mạng)'],
            ['Kết nối mở đồng thời', 'Thấp (đóng ngay sau 20 ms)', '**Cao** (10.000 kết nối treo song song trên Server)'],
            ['Mô hình Server yêu cầu', 'Mọi server (PHP-FPM, Java Thread)', 'Bắt buộc Event-driven / Async (Node.js, Go, Netty)'],
            ['Dễ mất thứ tự / sót tin?', 'Ít nếu dùng cursor', 'Có thể sót nếu sự kiện xảy ra đúng lúc đang reconnect → **bắt buộc dùng `since` cursor**'],
          ],
        },
      },
      {
        heading: 'Triển khai Long-polling đúng chuẩn với Cursor & Timeout',
        paragraphs: [
          'Một lỗi rất phổ biến khi viết Long-polling là **không gửi mốc thời gian/ID sự kiện cuối cùng (`since`)**. Nếu có 2 tin nhắn đến cách nhau 10 ms trong khi Client vừa nhận tin 1 và đang trên đường mở lại kết nối, tin 2 sẽ biến mất vĩnh viễn nếu Server chỉ dùng EventEmitter thuần trong RAM mà không đệm (buffer) hoặc kiểm tra cursor:',
        ],
        code: {
          language: 'javascript',
          caption: 'Client-side Long-polling an toàn (có cursor + xử lý lỗi bằng backoff)',
          content: `let lastEventId = 0;

async function startLongPoll(signal) {
  let retryDelayMs = 1000;
  while (!signal.aborted) {
    try {
      const res = await fetch(\`/api/events?since=\${lastEventId}\`, { signal });

      if (res.status === 200) {
        const events = await res.json();
        for (const ev of events) {
          renderEvent(ev);
          lastEventId = ev.id; // Cập nhật mốc để không bao giờ nhận sót hoặc trùng
        }
        retryDelayMs = 1000;
      } else if (res.status === 204) {
        // Timeout định kỳ bình thường → mở vòng mới ngay
        retryDelayMs = 1000;
      } else {
        throw new Error(\`HTTP \${res.status}\`);
      }
    } catch (err) {
      // Mạng rớt hoặc server 502 → nghỉ tăng dần trước khi thử lại
      await new Promise((r) => setTimeout(r, retryDelayMs));
      retryDelayMs = Math.min(retryDelayMs * 2, 30000);
    }
  }
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Cạn kiệt Thread Pool trên Server đồng bộ (Blocking I/O)',
        scenario: 'Triển khai Long-polling trên PHP-FPM (giới hạn 100 worker) hoặc Tomcat cấu hình 200 thread đồng bộ, mỗi thread gọi `sleep()` chờ DB.',
        impact: 'Chỉ cần **200 người dùng** mở tab cùng lúc là toàn bộ website tê liệt hoàn toàn, người thứ 201 bị treo mãi mãi dù CPU Server chỉ ở mức 2%!',
        mitigation: 'Chỉ triển khai Long-polling trên nền tảng bất đồng bộ / Event Loop (Node.js, Go goroutines, Java WebFlux/Virtual Threads) để giữ hàng chục nghìn kết nối rảnh với chỉ vài trăm MB RAM.',
      },
      {
        title: 'Thundering Herd (Bão tái kết nối đồng loạt)',
        scenario: 'Server phát 1 sự kiện broadcast cho 50.000 người dùng cùng lúc (ví dụ: chốt phiên Flash Sale 12:00), hoặc Restart Server khiến cả 50.000 kết nối Long-polling kết thúc trong cùng 1 giây.',
        impact: 'Cả 50.000 trình duyệt lập tức gọi lại `GET /events` trong cùng tích tắc → đánh sập Load Balancer và Database.',
        mitigation: 'Thêm **Random Jitter** (trễ ngẫu nhiên 100–2000 ms) khi reconnect sau lỗi hoặc sau sự kiện broadcast, và dùng HTTP/2 multiplexing để không phải bắt tay TCP/TLS lại từ đầu.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Làm màn hình chờ thanh toán QR VietQR',
        junior: 'Dùng `setInterval(..., 500)` bắn request liên tục 2 lần/giây, kể cả khi người dùng đã chuyển sang tab khác hoặc để quên máy 3 tiếng.',
        senior: 'Dùng Long-polling (hoặc SSE) có thời hạn tối đa bằng hạn mã QR (10 phút), tạm dừng khi `document.visibilityState === "hidden"` và luôn đặt timeout server (25s) nhỏ hơn timeout Nginx (60s).',
      },
      {
        topic: 'Xử lý Proxy / Load Balancer timeout',
        junior: 'Để Server treo kết nối vô thời hạn tới khi có sự kiện → Nginx/Cloudflare tự cắt ngang sau 60 giây trả về `504 Gateway Timeout` ngập log cảnh báo.',
        senior: 'Chủ động cho Server trả về `204 No Content` ở giây thứ 25–30 để chu trình kết nối luôn sạch sẽ, không kích hoạt cảnh báo lỗi 5xx trên hệ thống giám sát.',
      },
    ],
    myths: [
      {
        myth: 'Polling là kỹ thuật lạc hậu, tuyệt đối không bao giờ nên dùng trong dự án hiện đại.',
        truth:
          'Sai! Nếu dữ liệu chỉ cần cập nhật mỗi 30–60 giây (ví dụ: thống kê doanh thu hôm nay, kiểm tra trạng thái job xuất file Excel chạy nền), **Short Polling kết hợp `ETag`/`304 Not Modified`** lại cực kỳ đơn giản, dễ cache ở CDN và tiết kiệm công sức vận hành hơn WebSocket rất nhiều.',
      },
      {
        myth: 'Long-polling không tốn thêm băng thông HTTP Header như Short Polling.',
        truth:
          'Long-polling chỉ **giảm mạnh** số request khi ít sự kiện. Nếu tin nhắn bay liên tục 5 tin/giây (như livestream đông người), Long-polling phải mở đóng HTTP request 5 lần/giây, gửi lại hàng trăm byte Header/Cookie mỗi lần — lúc này WebSocket hoặc SSE vượt trội hoàn toàn.',
      },
    ],
    references: [
      { label: 'RFC 6202 — Known Issues and Best Practices for HTTP Long Polling', url: 'https://datatracker.ietf.org/doc/html/rfc6202' },
      { label: 'MDN — Fetch API & AbortController', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController' },
    ],
  },
  realWorld: [
    {
      app: 'VNPay / MoMo QR Gateway',
      tag: 'Thanh toán tức thì',
      title: 'Màn hình quét mã QR biết ngay bạn vừa chuyển khoản thành công bằng cách nào?',
      story:
        'Trên nhiều trang checkout web ngân hàng và ví điện tử, trình duyệt giữ một vòng lặp Polling có kiểm soát (hoặc Long-polling) hỏi trạng thái `order_status` kèm `ETag` trong vòng 15 phút sống của mã QR. Khi ngân hàng bắn Webhook sang Backend cập nhật trạng thái `PAID`, vòng lặp nhận kết quả ngay và tự động chuyển trang "Thanh toán thành công".',
      takeaway: 'Với màn hình chỉ tồn tại ngắn (1–15 phút) và ít sự kiện (chỉ 1 lần chuyển từ PENDING → PAID), Long-polling hoặc Polling có giới hạn thời gian cực kỳ ổn định và không bao giờ bị tường lửa công ty chặn.',
    },
  ],
  lab: {
    summary: 'Mở **Realtime Simulator** ở Tab ④ để so sánh trực quan số lượng request giữa Short Polling và Long-polling, sau đó chạy thử đoạn lệnh đo đạc với `curl`.',
    tools: ['Realtime Simulator', 'Terminal', 'curl'],
    steps: [
      {
        title: 'Quan sát sự khác biệt trên Realtime Simulator',
        instruction: 'Chọn chế độ **Short Polling** trước, để chạy 15 giây khi chưa phát sự kiện và đếm tổng số request thừa. Sau đó chuyển sang **Long-polling** và quan sát kết nối được giữ yên lặng cho tới khi bạn bấm phát sự kiện.',
      },
      {
        title: 'Thử nghiệm giữ kết nối và timeout bằng `curl`',
        instruction: 'Dùng `curl -i` gọi một endpoint mô phỏng trì hoãn 5 giây (tương tự Server giữ request Long-polling) và đo tổng thời gian kết nối.',
        command: 'curl.exe -i -w "\\nTotal time: %{time_total}s\\n" https://httpbin.org/delay/5',
        expectedOutput: 'HTTP/2 200 ... Total time: 5.23s (Request nằm chờ 5 giây rồi mới nhận phản hồi)',
        tip: 'Thử thêm `--max-time 3` để mô phỏng tình huống Proxy timeout sớm hơn Server!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong Long-polling, thời gian timeout phía Server (ví dụ 25s) luôn phải nhỏ hơn timeout của Load Balancer/Nginx (ví dụ 60s)?',
      'Nếu người dùng mở cùng lúc 8 tab trình duyệt cùng chạy Long-polling trên HTTP/1.1 vào cùng 1 domain, hiện tượng gì sẽ xảy ra với tab thứ 7 và thứ 8?',
    ],
  },
  quiz: [
    {
      id: 'm5-01-q1',
      kind: 'single',
      prompt: 'Nhược điểm lớn nhất của Short Polling với chu kỳ ngắn (1–2 giây) ở quy mô hàng chục nghìn người dùng là gì?',
      options: [
        'Không chạy được qua HTTPS',
        'Tạo ra hàng loạt request rỗng liên tục làm tốn CPU, băng thông header và gây tải vô ích lên Server/DB',
        'Trình duyệt không hỗ trợ hàm `setInterval`',
        'Không thể gửi kèm Cookie đăng nhập',
      ],
      correctIndex: 1,
      explanation: 'Dù không có dữ liệu mới, Short Polling vẫn bắn hàng chục nghìn request/giây khiến Server tốn tài nguyên phân tích header và truy vấn lặp lại.',
    },
    {
      id: 'm5-01-q2',
      kind: 'single',
      prompt: 'Trong kỹ thuật Long-polling, Server làm gì khi nhận được request từ Client nhưng chưa có sự kiện mới?',
      options: [
        'Trả về lỗi `404 Not Found` ngay lập tức',
        'Giữ (treo) HTTP request đó mở cho đến khi có dữ liệu mới hoặc đạt ngưỡng timeout định trước',
        'Tự mở một kết nối TCP mới ngược từ Server tới trình duyệt',
        'Chuyển đổi giao thức sang UDP',
      ],
      correctIndex: 1,
      explanation: 'Bản chất của Long-polling là Server giữ request ở trạng thái chờ (pending) thay vì phản hồi rỗng ngay lập tức.',
    },
    {
      id: 'm5-01-q3',
      kind: 'incident',
      context: 'Đội Backend cấu hình Long-polling treo kết nối tối đa 90 giây trên Node.js. Tuy nhiên, Nginx Reverse Proxy đặt phía trước có `proxy_read_timeout 60s`. Sau khi lên production, Dashboard giám sát đỏ rực vì hàng nghìn lỗi `504 Gateway Timeout` mỗi phút.',
      prompt: 'Cách xử lý chuẩn xác nhất để khắc phục sự cố này là gì?',
      options: [
        'Tắt hoàn toàn timeout trên Nginx để treo vĩnh viễn',
        'Giảm timeout giữ kết nối của ứng dụng xuống nhỏ hơn Nginx (ví dụ 25–30s) và chủ động trả về `204 No Content` để Client mở lại kết nối sạch sẽ',
        'Chuyển toàn bộ về Short Polling mỗi 0.5 giây',
        'Chặn mã lỗi 504 ở trình duyệt',
      ],
      correctIndex: 1,
      explanation: 'Ứng dụng phải luôn chủ động đóng vòng Long-polling sớm hơn các lớp Proxy/CDN phía trước bằng `204 No Content` để tránh lỗi 504 giả.',
    },
    {
      id: 'm5-01-q4',
      kind: 'single',
      prompt: 'Vì sao Client trong Long-polling bắt buộc phải đính kèm tham số mốc dữ liệu như `?since=event_id` ở mỗi lần gọi lại?',
      options: [
        'Để mã hóa dữ liệu thay cho TLS',
        'Để không bỏ sót các sự kiện phát sinh trong khoảng thời gian ngắn giữa hai lần đóng và mở lại request',
        'Để trình duyệt bỏ qua kiểm tra CORS',
        'Để ép Server nén Gzip',
      ],
      correctIndex: 1,
      explanation: 'Giữa lúc nhận phản hồi cũ và gửi request Long-polling mới luôn có khoảng trễ vài chục ms; tham số `since` giúp Server trả bù mọi sự kiện phát sinh trong khe hở đó.',
    },
    {
      id: 'm5-01-q5',
      kind: 'single',
      prompt: 'Vì sao triển khai Long-polling trên Server kiểu "1 Thread đồng bộ cho mỗi Request" (như PHP-FPM cổ điển) lại cực kỳ nguy hiểm?',
      options: [
        'Vì PHP không trả về JSON được',
        'Vì mỗi kết nối đang chờ giữ chặt 1 worker/thread trong hàng chục giây, nhanh chóng làm cạn kiệt toàn bộ pool và chặn mọi người dùng khác',
        'Vì Thread không đọc được Header HTTP',
        'Vì nó tiêu tốn dung lượng ổ cứng',
      ],
      correctIndex: 1,
      explanation: 'Long-polling yêu cầu giữ hàng chục nghìn kết nối rảnh đồng thời, nên cần mô hình Non-blocking I/O / Event Loop thay vì blocking thread.',
    },
  ],
  interview: [
    {
      question: 'Trên HTTP/1.1, điều gì xảy ra nếu người dùng mở 7 tab của cùng một web app và mỗi tab đều chạy 1 kết nối Long-polling?',
      answer:
        'Trình duyệt giới hạn tối đa **6 kết nối TCP đồng thời trên mỗi origin (domain)** với HTTP/1.1. Nếu 6 tab chiếm sạch 6 kết nối cho Long-polling đang treo, tab thứ 7 (và mọi request tải ảnh/API khác trên cùng domain) sẽ bị **treo cứng (head-of-line blocking ở mức connection pool)**! Cách khắc phục: bật **HTTP/2** (multiplexing hàng trăm stream trên 1 kết nối TCP) hoặc dùng `BroadcastChannel` / `SharedWorker` để các tab dùng chung 1 kết nối duy nhất.',
    },
  ],
  deliverable: {
    title: 'Thiết kế cơ chế cập nhật trạng thái "Xuất báo cáo Excel nặng" bằng Polling có kiểm soát',
    brief: `Một hệ thống ERP cho phép kế toán bấm xuất báo cáo 500.000 dòng (mất từ 5 giây đến 3 phút mới xong). Hãy thiết kế luồng API bằng Polling hoặc Long-polling gồm:
1) Endpoint khởi tạo job và mã HTTP trả về
2) Endpoint kiểm tra trạng thái kèm chiến lược tần suất / timeout để không đánh sập server
3) Xử lý khi người dùng tắt tab hoặc server bị quá tải.`,
    rubric: [
      '35% Thiết kế đúng luồng bất đồng bộ (`POST /exports` trả `202 Accepted` kèm `jobId` và `Location`/`Retry-After`)',
      '35% Chọn chiến lược Polling giãn dần (Adaptive Polling) hoặc Long-polling có timeout hợp lý (< Proxy timeout) kèm `ETag`',
      '30% Có phương án dừng khi ẩn tab/hủy yêu cầu (`AbortController`) và xử lý lỗi mạng bằng Exponential Backoff',
    ],
    sampleSolution: `- **1) Khởi tạo Job:** \`POST /api/reports/export\` đẩy task vào Queue và trả ngay \`202 Accepted\` với \`{ "jobId": "exp_882", "status": "PENDING" }\` kèm header \`Retry-After: 2\`.\n- **2) Kiểm tra tiến độ:** Dùng **Adaptive Short Polling** (hoặc Long-polling 25s): hỏi sau 2s → 3s → 5s → tối đa 10s (tối ưu cho tác vụ kéo dài vài phút) với header \`If-None-Match\` (trả \`304 Not Modified\` nếu % tiến độ chưa đổi).\n- **3) Bảo vệ hệ thống:** Gắn \`AbortController\` khi người dùng đóng modal/chuyển trang; dùng \`Page Visibility API\` giảm tần suất khi tab bị ẩn; đặt giới hạn tổng thời gian chờ (5 phút) để tránh vòng lặp vô hạn.`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Nếu một sự kiện lớn khiến 30.000 Client Long-polling nhận phản hồi cùng lúc và lập tức gọi lại Server, bạn làm thế nào để API Gateway không bị nghẽn cổ chai?',
      expectedPoints: 'Áp dụng **HTTP/2** để tái sử dụng kết nối TCP/TLS có sẵn (tránh bão TLS Handshake); thêm **Random Jitter** phía Client khi mở lại kết nối sau sự kiện broadcast lớn; và tách nhóm kết nối Long-polling ra cụm Edge/Gateway riêng để không ảnh hưởng tới các API nghiệp vụ quan trọng khác.',
    },
    {
      role: 'Tech Lead',
      question: 'Khi nào bạn cố tình chọn Short Polling (mỗi 30 giây) thay vì Long-polling hay WebSocket dù cả team đều biết dùng WebSocket?',
      expectedPoints: 'Khi bài toán không đòi hỏi độ trễ dưới giây (ví dụ: đếm số thông báo chưa đọc trên header web tin tức, dashboard theo dõi doanh thu theo phút), vì Short Polling hoàn toàn stateless, dễ cache trên CDN/Redis, dễ scale ngang và chi phí phát triển + vận hành gần như bằng 0.',
    },
  ],
};

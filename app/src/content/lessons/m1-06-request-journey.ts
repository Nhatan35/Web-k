import type { Lesson } from '../../types';

export const m1_06_request_journey: Lesson = {
  slug: 'm1-06-request-journey',
  module: 1,
  order: 6,
  code: '1.6',
  title: 'Hành trình đầy đủ của một request',
  subtitle: 'Bài tổng hợp Module 1: Từ cú bấm Enter ở thanh địa chỉ đến lúc trang Shopee hiện ra hoàn chỉnh.',
  minutes: 15,
  level: 'intermediate',
  simulator: 'packet-journey',
  outcomes: [
    'Ghép nối trọn vẹn các mắt xích của Module 1: URL → DNS → TCP → TLS → HTTP → Render',
    'Biết mỗi chặng trong hành trình tốn khoảng bao nhiêu mili-giây',
    'Đọc được biểu đồ Timing trên Chrome DevTools và lệnh curl.exe -w',
    'Tự tin trả lời câu hỏi phỏng vấn kinh điển: "Chuyện gì xảy ra khi gõ URL và nhấn Enter?"',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'https://shopee.vn', x: 110, y: 230 },
    { id: 'dns', kind: 'dns', label: 'DNS Resolver', sublabel: 'Tìm IP', x: 350, y: 95 },
    { id: 'router', kind: 'router', label: 'Router / ISP', sublabel: 'NAT & Định tuyến', x: 430, y: 365 },
    { id: 'server', kind: 'server', label: 'Web Server', sublabel: '143.92.73.10:443', x: 790, y: 230 },
  ],
  edges: [
    { from: 'browser', to: 'dns', label: '1. DNS Lookup' },
    { from: 'browser', to: 'router', label: 'LAN' },
    { from: 'router', to: 'server', label: '2. TCP + 3. TLS + 4. HTTP' },
  ],
  steps: [
    {
      title: '0 ms — Bạn gõ https://shopee.vn và nhấn Enter',
      shortTitle: 'Phân tích URL',
      phase: 'setup',
      body: 'Trình duyệt tách URL thành 3 phần: giao thức `https` (tức là mã hóa TLS, cổng mặc định `443`), tên miền `shopee.vn`, và đường dẫn `/` (trang chủ).',
      visibleNodes: ['browser'],
      highlight: ['browser'],
      packets: [],
      metrics: { 'Thời gian': '0 ms', 'Cổng đích': '443 (HTTPS)' },
    },
    {
      title: 'Bước 1 — Tra cứu DNS để đổi tên miền ra IP',
      shortTitle: '1. DNS',
      phase: 'solution',
      body: 'Nếu chưa có trong cache, trình duyệt hỏi `Resolver` (như đã học ở bài 1.5) để lấy địa chỉ IP `143.92.73.10`. Lần đầu tốn ~20–60 ms; nếu cache HIT chỉ tốn ~1 ms.',
      visibleNodes: ['browser', 'dns'],
      highlight: ['dns'],
      packets: [
        { from: 'browser', to: 'dns', type: 'dns', label: 'shopee.vn?' },
        { from: 'dns', to: 'browser', type: 'response', label: '143.92.73.10' },
      ],
      metrics: { 'Pha': 'DNS Lookup', 'Tích lũy': '~25 ms' },
    },
    {
      title: 'Bước 2 — Bắt tay 3 bước TCP (qua NAT của Router nhà)',
      shortTitle: '2. TCP',
      phase: 'solution',
      body: 'Trình duyệt mở `Socket` với cổng tạm (ví dụ `55102`), đi qua `NAT` của router nhà tới `143.92.73.10:443` và thực hiện `SYN` → `SYN-ACK` → `ACK` (tốn 1 RTT).',
      visibleNodes: ['browser', 'router', 'server'],
      highlight: ['router'],
      packets: [
        { from: 'browser', to: 'router', type: 'syn', label: 'SYN' },
        { from: 'router', to: 'server', type: 'syn', label: 'SYN (NAT)' },
        { from: 'server', to: 'browser', type: 'syn', label: 'SYN-ACK' },
        { from: 'browser', to: 'server', type: 'syn', label: 'ACK' },
      ],
      metrics: { 'Pha': 'TCP Connect', 'Tích lũy': '~60 ms' },
    },
    {
      title: 'Bước 3 — Bắt tay mã hóa TLS 1.3 (HTTPS)',
      shortTitle: '3. TLS',
      phase: 'solution',
      body: 'Vì là `https://`, hai bên cần thêm 1 RTT bắt tay `TLS`: kiểm tra chứng chỉ số xem có đúng là Shopee thật không, và thỏa thuận khóa bí mật để mã hóa mọi dữ liệu sắp gửi (sẽ học sâu ở bài 2.6).',
      visibleNodes: ['browser', 'router', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'server', type: 'event', label: 'ClientHello (TLS 1.3)' },
        { from: 'server', to: 'browser', type: 'event', label: 'Chứng chỉ + Khóa phiên' },
      ],
      metrics: { 'Pha': 'SSL / TLS', 'Tích lũy': '~95 ms' },
    },
    {
      title: 'Bước 4 — Gửi HTTP Request & chờ TTFB',
      shortTitle: '4. HTTP & TTFB',
      phase: 'solution',
      body: 'Đường ống an toàn đã mở! Trình duyệt gửi `GET / HTTP/2` (đã mã hóa). Server chạy code backend, truy vấn database/cache rồi gửi byte đầu tiên về — khoảng chờ này chính là `TTFB`.',
      visibleNodes: ['browser', 'router', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET / HTTP/2 (mã hóa)' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (Byte đầu tiên!)' },
      ],
      metrics: { 'Pha': 'TTFB', 'Tích lũy': '~165 ms' },
    },
    {
      title: 'Bước 5 — Tải HTML, rồi tải tiếp CSS, JS, Ảnh & vẽ trang',
      shortTitle: '5. Render',
      phase: 'solution',
      body: 'Trình duyệt tải xong file HTML, đọc các thẻ `<link>`, `<script>`, `<img>` rồi tái sử dụng kết nối đang mở để tải song song hàng chục tài nguyên và vẽ trang lên màn hình.',
      visibleNodes: ['browser', 'router', 'server'],
      highlight: ['browser'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'CSS · JS · Ảnh' },
        { from: 'server', to: 'browser', type: 'response', label: 'Hiển thị hoàn chỉnh!' },
      ],
      metrics: { 'Hoàn tất': '~450 ms', 'Trạng thái': 'Trang đã hiện!' },
    },
    {
      title: 'Chúc mừng bạn hoàn thành Module 1!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Chỉ trong chưa đầy nửa giây, 6 tầng công nghệ đã phối hợp nhịp nhàng: **URL → DNS → IP/NAT → TCP → TLS → HTTP**. Ở Module 2, ta sẽ mổ xẻ sâu vào ngôn ngữ **HTTP**!',
      visibleNodes: ['browser', 'dns', 'router', 'server'],
      packets: [
        { from: 'browser', to: 'dns', type: 'dns', label: 'DNS' },
        { from: 'browser', to: 'server', type: 'request', label: 'TCP + TLS + HTTP' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK' },
      ],
      metrics: { 'Module 1': '6 / 6 bài ✓', 'Tiếp theo': 'Module 2: HTTP' },
    },
  ],
  theory: {
    intro:
      'Đây là bài "ráp mảnh ghép" quan trọng nhất của Module 1. Khi hiểu trọn hành trình này bằng câu chuyện đi mua đồ ngoài đời thật, bạn sẽ trả lời trôi chảy câu hỏi phỏng vấn nổi tiếng nhất ngành phần mềm: *"Chuyện gì xảy ra khi bạn gõ một địa chỉ web và bấm Enter?"*',
    beginnerAnalogy: {
      headline: 'Mở một trang web giống hệt 6 bước đi mua hàng ở một cửa tiệm vàng uy tín!',
      story:
        'Mỗi lần bạn gõ `https://shopee.vn` và bấm Enter, chỉ trong chưa đầy **nửa giây (0,45 giây)**, trình duyệt âm thầm thực hiện đủ 6 bước giống như bạn đi mua hàng:\n1. **Đọc mẩu giấy ghi tên cửa hàng (`Parse URL`):** Thấy chữ `https://` nghĩa là tiệm có bảo vệ bảo mật cao (cổng 443), tên tiệm là `shopee.vn`, muốn vào gian chính (`/`).\n2. **Tra Google Maps tìm địa chỉ số nhà (`DNS`):** Đổi tên `shopee.vn` thành tọa độ số `143.92.73.10`.\n3. **Tới trước cửa, gõ cửa chào nhau mở cổng (`TCP 3-Way Handshake`):** *"Alo tiệm mở cửa không? – Mở, mời vào! – Cảm ơn tôi vào đây!"* (Tốn 1 vòng đi-về).\n4. **Kiểm tra giấy phép kinh doanh & thống nhất mật mã nói chuyện riêng (`TLS`):** Bạn soi thẻ chứng chỉ thật để chắc chắn không bước nhầm vào tiệm giả mạo, rồi hai bên chọn mật mã bí mật để không ai đứng ngoài nghe lén được.\n5. **Đọc yêu cầu mua hàng & chờ nhân viên vào kho lấy (`HTTP Request + TTFB`):** Bạn nói *"Cho tôi xem trang chủ!"*, nhân viên chạy vào kho lục sổ sách rồi mang món đầu tiên ra.\n6. **Nhận đủ túi hàng & bày ra bàn ngắm (`Download + Render`):** Bạn mang file HTML, ảnh, màu sắc về rồi sắp xếp đẹp mắt lên màn hình cho mắt bạn nhìn thấy!',
      mapping: [
        {
          realLife: 'Tra Google Maps từ tên tiệm ra số nhà',
          techConcept: '`DNS` Lookup',
          meaning: 'Đổi tên miền `shopee.vn` sang địa chỉ IP `143.92.73.10`.',
        },
        {
          realLife: 'Gõ cửa chào 3 câu để mở cổng giao dịch',
          techConcept: '`TCP` Handshake',
          meaning: 'Mở đường ống truyền dữ liệu tin cậy (mất 1 `RTT`).',
        },
        {
          realLife: 'Kiểm tra giấy phép thật & nói bằng mật mã riêng',
          techConcept: '`TLS` Handshake (HTTPS)',
          meaning: 'Chống giả mạo trang web và mã hóa toàn bộ dữ liệu trên đường truyền.',
        },
        {
          realLife: 'Thời gian chờ nhân viên chạy vào kho lấy món hàng đầu tiên',
          techConcept: '`TTFB` (Time To First Byte)',
          meaning: 'Cho biết backend/database của server xử lý nhanh hay chậm.',
        },
        {
          realLife: 'Nhận hết đồ mang về bày biện ra bàn cho đẹp',
          techConcept: 'Content Download & Browser Render',
          meaning: 'Tải hết HTML/CSS/JS/ảnh và vẽ thành giao diện hoàn chỉnh trên màn hình.',
        },
      ],
    },
    sections: [
      {
        heading: 'Giải thích chậm: Vì sao lần bấm đầu chậm hơn các lần bấm tiếp theo?',
        paragraphs: [
          'Lần đầu tiên ghé một website mới tinh (gọi là **Cold Connection**), trình duyệt phải làm đủ cả 4 chặng khởi động: tra `DNS` (1 vòng) + bắt tay `TCP` (1 vòng) + bắt tay `TLS` (1 vòng) + xin trang `HTTP` (1 vòng) = tốn tới **3–4 vòng `RTT`**!',
          'Nhưng ngay khi trang chủ mở ra, trình duyệt **giữ nguyên cánh cửa đang mở** (không gõ cửa lại, không kiểm tra giấy phép lại — nhờ **Keep-Alive** và **HTTP/2**). Do đó khi bạn bấm xem sản phẩm thứ 2, thứ 3, trình duyệt đi thẳng vào Bước 5 nên trang bật lên nhanh gần gấp 3–4 lần!',
        ],
      },
      {
        heading: 'Bảng phân bổ thời gian điển hình (lần truy cập đầu tiên)',
        paragraphs: ['Giả sử bạn ở Việt Nam truy cập một máy chủ đặt tại Singapore (RTT ≈ 35 ms):'],
        table: {
          headers: ['Giai đoạn', 'Tên trong DevTools', 'Thời gian ước tính', 'Tốn bao nhiêu RTT?'],
          rows: [
            ['1. Tra cứu tên miền', 'DNS Lookup', '1 – 60 ms', '0 (cache) hoặc 1–3'],
            ['2. Bắt tay TCP', 'Initial connection', '~35 ms', '1 RTT'],
            ['3. Bắt tay TLS 1.3', 'SSL', '~35 ms', '1 RTT'],
            ['4. Chờ server xử lý', 'Waiting for server response (`TTFB`)', '50 – 200 ms', '1 RTT + thời gian server'],
            ['5. Tải nội dung HTML', 'Content Download', '10 – 100 ms', 'Tùy dung lượng & băng thông'],
          ],
        },
      },
      {
        heading: 'Đo từng pha chính xác bằng curl.exe',
        paragraphs: [
          'Bạn không cần đoán mò — `curl.exe` cho phép in ra thời gian từng pha tính đến từng phần nghìn giây bằng tùy chọn `-w` (write-out):',
        ],
        code: {
          language: 'powershell',
          caption: 'Đo DNS, TCP, TLS và TTFB bằng curl.exe trên Windows',
          content: 'curl.exe -o NUL -s -w "DNS: %{time_namelookup}s`nTCP: %{time_connect}s`nTLS: %{time_appconnect}s`nTTFB: %{time_starttransfer}s`nTotal: %{time_total}s`n" https://shopee.vn',
        },
      },
      {
        heading: 'Biểu đồ chuỗi thời gian trọn vẹn (Waterfall từ 0 ms đến khi vẽ trang)',
        paragraphs: [
          'Nhìn vào sơ đồ chuỗi dưới đây, bạn sẽ thấy **độ trễ không chỉ đến từ 1 nguyên nhân**, mà là tổng cộng dồn của nhiều vòng RTT liên tiếp:',
        ],
        code: {
          language: 'text',
          caption: 'Tổng cộng 3–4 vòng RTT trước khi nhận được HTML đầu tiên (khi chưa có cache)',
          content: `0 ms   | [DNS]      shopee.vn → 143.92.73.10       (~25 ms nếu MISS, 1 ms nếu HIT)
25 ms  | [TCP]      SYN → SYN-ACK → ACK            (~35 ms = 1 RTT)
60 ms  | [TLS 1.3]  ClientHello ↔ ServerHello+Cert (~35 ms = 1 RTT)
95 ms  | [HTTP]     GET / HTTP/2 → Server xử lý    (~70 ms = 1 RTT + xử lý backend = TTFB)
165 ms | [Download] Tải hết HTML + tải song song CSS/JS/Ảnh → Vẽ trang (~450 ms)`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Chi phí "Khởi động lạnh" (Cold Connection) trên mạng 4G độ trễ cao',
        scenario: 'Khách hàng ở vùng sâu dùng 4G có `RTT = 150 ms`. Một lần truy cập mới tốn: DNS (150ms) + TCP (150ms) + TLS 1.3 (150ms) + HTTP (150ms) = **600 ms** trước cả khi server kịp chạy 1 dòng code!',
        impact: 'Web cảm giác chậm chạp nặng nề dù backend tối ưu chỉ mất 20 ms xử lý.',
        mitigation: 'Dùng CDN đặt gần người dùng (giảm RTT), bật **HTTP/3 (QUIC)** (gộp TCP + TLS vào 1 RTT hoặc 0-RTT), và dùng `<link rel="preconnect">` cho domain API/CDN quan trọng.',
      },
      {
        title: 'Tắc nghẽn hàng đợi trình duyệt (Connection Queueing)',
        scenario: 'Trang web cũ chạy HTTP/1.1 tải 80 tấm ảnh từ cùng 1 domain. Chrome chỉ mở tối đa **6 kết nối TCP song song** trên mỗi domain.',
        impact: '74 tấm ảnh còn lại phải ngồi chờ trong hàng đợi (`Queueing / Stalled` kéo dài hàng giây trong DevTools).',
        mitigation: 'Nâng cấp lên **HTTP/2 hoặc HTTP/3** (ghép hàng trăm request song song trên 1 kết nối duy nhất) và bật lazy-loading ảnh.',
      },
      {
        title: 'Chuỗi chuyển hướng nhiều tầng (Redirect Chain: http → https → www)',
        scenario: 'Người dùng bấm link `http://shop.vn` → server redirect 301 sang `https://shop.vn` → server lại redirect 301 tiếp sang `https://www.shop.vn`.',
        impact: 'Trình duyệt phải thực hiện 2–3 lần tra DNS + bắt tay TCP/TLS nối tiếp nhau, đốt thêm 300–600 ms trước khi bắt đầu tải HTML thật.',
        mitigation: 'Chuyển hướng trực tiếp 1 bước duy nhất tới URL chuẩn (`https://www.shop.vn`), kết hợp bật header **HSTS Preload**.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Tối ưu tốc độ website',
        junior: 'Đoán mò rồi đi nén ảnh hoặc nâng cấp CPU server dù chưa từng mở tab Timing.',
        senior: 'Đo thực tế bằng `curl.exe -w` và Chrome Timing để biết **chính xác pha nào chiếm nhiều ms nhất** (DNS? TLS? TTFB? Download?) rồi tối ưu đúng nút thắt đó.',
      },
      {
        topic: 'Trả lời câu hỏi "Gõ URL và nhấn Enter"',
        junior: 'Chỉ trả lời chung chung: "Trình duyệt gửi request lên server, server trả HTML về".',
        senior: 'Trình bày mạch lạc đủ 6 tầng: Parse URL → DNS (Cache + TTL) → IP/NAT → TCP 3-way handshake → TLS 1.3 → HTTP/2 + TTFB → DOM/CSSOM Render, kèm ước lượng ms từng pha.',
      },
    ],
    myths: [
      {
        myth: 'Mỗi tấm ảnh trên trang web đều phải làm lại từ đầu DNS + TCP + TLS.',
        truth:
          'Không! Nhờ **HTTP Keep-Alive** (HTTP/1.1) và **Multiplexing** (HTTP/2, HTTP/3), trình duyệt tái sử dụng lại đúng kết nối TCP + TLS đã mở sẵn để tải hàng chục file nối tiếp hoặc song song.',
      },
    ],
    references: [
      { label: 'High Performance Browser Networking (miễn phí)', url: 'https://hpbn.co/' },
      { label: 'curl write-out variables', url: 'https://curl.se/docs/manpage.html#-w' },
    ],
  },
  realWorld: [
    {
      app: 'Tối ưu tốc độ trang thương mại điện tử',
      tag: 'Kinh doanh thật',
      title: 'Cắt giảm 100 ms độ trễ có thể tăng doanh thu đáng kể',
      story:
        'Amazon và Google từng công bố nghiên cứu cho thấy mỗi 100 ms chậm thêm làm giảm tỉ lệ mua hàng rõ rệt. Đó là lý do các trang lớn dùng CDN đặt ngay tại Việt Nam (giảm `RTT` từ 180 ms xuống 15 ms), bật TLS 1.3 (bớt 1 RTT bắt tay) và đặt TTL hợp lý cho DNS.',
      takeaway: 'Hiểu từng mili-giây trong hành trình request giúp bạn biết chính xác phải tối ưu khâu nào trước.',
    },
  ],
  lab: {
    summary: 'Đo thực tế từng giai đoạn DNS → TCP → TLS → TTFB bằng `curl.exe` và đối chiếu với tab Timing trong Chrome DevTools.',
    tools: ['PowerShell', 'curl.exe', 'Chrome DevTools'],
    folderPath: 'labs/m1-06-measure-timing',
    steps: [
      {
        title: 'Đo thời gian từng pha với curl.exe',
        instruction: 'Chạy script có sẵn trong `labs/m1-06-measure-timing/solution/measure.mjs` hoặc chạy trực tiếp lệnh `curl.exe` dưới đây.',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-06-measure-timing\\solution\\measure.mjs https://vnexpress.net',
        expectedOutput: 'DNS: 0.015s | TCP: 0.031s | TLS: 0.068s | TTFB: 0.145s | Total: 0.190s',
      },
      {
        title: 'So sánh một trang trong nước và một trang ở Mỹ',
        instruction: 'Chạy lại script trên với `https://example.com` rồi so sánh cột `TCP` và `TLS` với `https://vnexpress.net`.',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-06-measure-timing\\solution\\measure.mjs https://example.com',
      },
      {
        title: 'Đối chiếu với Chrome DevTools → Timing',
        instruction: 'Mở Chrome DevTools tab Network (Disable cache) → truy cập `https://example.com` → bấm vào dòng đầu tiên → mở tab con **Timing** và đối chiếu các con số DNS, Initial connection, SSL, TTFB.',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong kết quả `curl.exe -w`, giá trị `time_appconnect` (TLS) luôn lớn hơn `time_connect` (TCP)? (Gợi ý: các biến của curl là thời gian *tích lũy* tính từ 0).',
      'Nếu bạn thấy `DNS = 5ms`, `TCP = 20ms`, `TLS = 45ms`, nhưng `TTFB = 2400ms`, bạn sẽ báo cho đội mạng hay đội backend kiểm tra?',
    ],
  },
  quiz: [
    {
      id: 'm1-06-q1',
      kind: 'single',
      prompt: 'Thứ tự đúng của các bước khi truy cập `https://shopee.vn` lần đầu tiên là:',
      options: [
        'HTTP → TLS → TCP → DNS',
        'DNS → TCP → TLS → HTTP',
        'TCP → DNS → HTTP → TLS',
        'TLS → DNS → TCP → HTTP',
      ],
      correctIndex: 1,
      explanation: 'Phải có IP (DNS) mới mở được kết nối TCP, có TCP mới bắt tay mã hóa TLS, sau đó mới gửi HTTP request.',
    },
    {
      id: 'm1-06-q2',
      kind: 'incident',
      context: 'Kết quả đo `curl.exe -w` của một trang web: DNS = 8ms, TCP = 25ms, TLS = 55ms, TTFB = 3.200ms.',
      prompt: 'Nút thắt cổ chai (bottleneck) đang nằm ở đâu?',
      options: [
        'Máy chủ DNS phản hồi quá chậm',
        'Đường truyền mạng quá xa',
        'Backend / Database của server xử lý yêu cầu quá lâu trước khi trả về byte đầu tiên',
        'Chứng chỉ SSL bị hết hạn',
      ],
      correctIndex: 2,
      explanation: 'DNS, TCP và TLS đều rất nhanh (tổng 55 ms), nhưng từ lúc gửi request tới byte đầu tiên mất hơn 3 giây → chậm do xử lý phía server/DB.',
    },
    {
      id: 'm1-06-q3',
      kind: 'single',
      prompt: 'Vì sao khi tải 50 tấm ảnh từ cùng một máy chủ, trình duyệt không cần thực hiện lại 50 lần bắt tay TCP + TLS?',
      options: [
        'Vì ảnh không cần dùng TCP',
        'Vì trình duyệt tái sử dụng kết nối đã mở sẵn (Keep-Alive / HTTP/2 Multiplexing)',
        'Vì ảnh chỉ gửi qua DNS',
        'Vì Windows tự nén 50 ảnh thành 1 file',
      ],
      correctIndex: 1,
      explanation: 'Tái sử dụng kết nối (persistent connection) và ghép kênh (multiplexing) giúp tiết kiệm hàng chục RTT.',
    },
    {
      id: 'm1-06-q4',
      kind: 'single',
      prompt: 'Ở pha bắt tay `TLS`, mục đích quan trọng nhất ngoài việc mã hóa dữ liệu là gì?',
      options: [
        'Đổi tên miền thành địa chỉ IP',
        'Xác thực danh tính máy chủ (qua chứng chỉ số) để đảm bảo không nói chuyện nhầm với kẻ giả mạo',
        'Nén ảnh sang định dạng WebP',
        'Cấp địa chỉ IP Private cho máy bạn',
      ],
      correctIndex: 1,
      explanation: 'TLS vừa mã hóa đường truyền, vừa xác thực server bằng chứng chỉ số do tổ chức tin cậy (CA) ký.',
    },
    {
      id: 'm1-06-q5',
      kind: 'single',
      prompt: 'Nếu đặt máy chủ gần người dùng hơn (từ Mỹ về Singapore/Việt Nam), chỉ số nào sẽ giảm rõ rệt nhất?',
      options: [
        'Kích thước file HTML',
        'RTT — kéo theo thời gian bắt tay TCP, TLS và TTFB đều giảm',
        'Số lượng bản ghi MX trong DNS',
        'Số cổng tối đa của TCP',
      ],
      correctIndex: 1,
      explanation: 'Khoảng cách địa lý nhỏ hơn giúp giảm RTT trực tiếp, làm mọi pha bắt tay và truyền tải đều nhanh hơn.',
    },
  ],
  interview: [
    {
      question: 'Hãy trả lời trọn vẹn câu hỏi kinh điển: "Chuyện gì xảy ra khi bạn gõ https://shopee.vn vào Chrome và bấm Enter?"',
      answer:
        '1) Chrome phân tích URL (`https`, host `shopee.vn`, port `443`). 2) Tra `DNS` (cache trình duyệt/OS → Resolver → Root → TLD → Authoritative) lấy IP. 3) Mở Socket, qua `NAT` router nhà, bắt tay 3 bước `TCP` (`SYN`, `SYN-ACK`, `ACK`). 4) Bắt tay `TLS` xác thực chứng chỉ và tạo khóa mã hóa. 5) Gửi `HTTP GET /` qua kênh mã hóa. 6) Server xử lý và trả HTML (`200 OK`). 7) Trình duyệt phân tích HTML, tải tiếp CSS/JS/ảnh qua kết nối đang mở và vẽ trang lên màn hình.',
    },
  ],
  deliverable: {
    title: 'Báo cáo chẩn đoán hiệu năng cho 3 website có triệu chứng Timing khác nhau',
    brief: `Bạn đo \`curl.exe -w\` (lưu ý giá trị curl là thời gian *tích lũy*) cho 3 trang web và thu được:
- **Web A:** DNS = 0.01s | TCP = 0.03s | TLS = 0.06s | TTFB = 2.85s | Total = 2.90s
- **Web B:** DNS = 0.01s | TCP = 0.24s | TLS = 0.72s | TTFB = 1.00s | Total = 1.15s
- **Web C:** DNS = 0.01s | TCP = 0.03s | TLS = 0.06s | TTFB = 0.12s | Total = 4.60s

Với từng Web (A, B, C): 1) Tính thời gian riêng từng pha (không tích lũy), 2) Chẩn đoán nút thắt cổ chai nằm ở đâu, 3) Đề xuất 2 giải pháp kỹ thuật cụ thể nhất.`,
    rubric: [
      '30% Trừ đúng thời gian tích lũy để ra thời lượng thực của từng pha (TCP = connect - dns, TLS = appconnect - connect...)',
      '30% Khoanh vùng chính xác 3 nút thắt: A = Backend/DB (TTFB ~2.79s), B = Vị trí server quá xa/TLS 1.2 (RTT ~230ms), C = Payload quá nặng/chưa nén (Download ~4.48s)',
      '25% Giải pháp tương ứng trúng đích cho từng trang (Index DB/Redis cho A; CDN/Singapore + TLS 1.3 cho B; gzip/brotli + WebP + chia nhỏ bundle cho C)',
      '15% Trình bày rõ ràng, dễ hiểu cho cả quản lý kỹ thuật',
    ],
    sampleSolution: `- **Web A (Nút thắt: Backend / Database):**
  - Thời lượng riêng: DNS 10ms · TCP 20ms · TLS 30ms · **Xử lý server 2.790ms** · Download 50ms.
  - Giải pháp: Mạng rất nhanh, không phải lỗi CDN. Kiểm tra câu truy vấn SQL chậm (thêm Index), bật Redis cache hoặc tối ưu API gọi nội bộ.
- **Web B (Nút thắt: Khoảng cách vật lý xa + TLS 1.2 tốn 2 RTT):**
  - Thời lượng riêng: DNS 10ms · **TCP 230ms (≈ 1 RTT)** · **TLS 480ms (≈ 2 RTT)** · Server+1RTT 280ms · Download 150ms.
  - Giải pháp: Đưa máy chủ/CDN về gần Việt Nam/Singapore (kéo RTT từ 230ms xuống ~35ms) và nâng cấp lên TLS 1.3 + HTTP/3 để cắt giảm số vòng bắt tay.
- **Web C (Nút thắt: Content Download quá nặng):**
  - Thời lượng riêng: DNS 10ms · TCP 20ms · TLS 30ms · TTFB 60ms · **Download 4.480ms**.
  - Giải pháp: Bật nén Brotli/Gzip, chuyển ảnh sang WebP/AVIF, tách nhỏ JavaScript bundle và dùng CDN.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu khách hàng truy cập `http://shopee.vn` (thiếu chữ `s`), hành trình có bị thêm chi phí thời gian không?',
      expectedPoints: 'Có! Trình duyệt phải mở kết nối cổng 80 (1 RTT TCP + 1 RTT HTTP) chỉ để nhận về mã chuyển hướng `301/307` sang `https://shopee.vn`, rồi mới làm lại TCP + TLS trên cổng 443. Cơ chế **HSTS Preload** giúp trình duyệt tự nâng cấp lên HTTPS ngay từ đầu mà không tốn vòng gọi cổng 80.',
    },
    {
      role: 'Security Lead',
      question: 'Trong hành trình HTTPS, phần nào của yêu cầu bị lộ ra cho nhà mạng ISP thấy và phần nào được mã hóa?',
      expectedPoints: 'ISP vẫn thấy được IP đích, Port 443, và tên miền (qua truy vấn DNS truyền thống nếu không dùng DoH, và trường SNI trong ClientHello). Tuy nhiên đường dẫn URL cụ thể (`/don-hang/123`), Headers, Cookie, mật khẩu và toàn bộ nội dung HTML/JSON đều được TLS mã hóa hoàn toàn.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao kết quả đo `curl.exe` ở lần chạy thứ 2 thường nhanh hơn lần 1 dù `curl` không giữ kết nối TCP?',
      expectedPoints: 'Nhờ DNS Cache ở hệ điều hành (và ISP Resolver) đã lưu sẵn IP từ lần 1 nên pha `DNS Lookup` giảm từ vài chục ms xuống ~1 ms; đồng thời phía server/CDN cũng đã làm nóng (warm up) cache cho tài nguyên đó.',
    },
  ],
};

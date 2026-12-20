import type { Lesson } from '../../types';

export const m2_07_http_versions: Lesson = {
  slug: 'm2-07-http-versions',
  module: 2,
  order: 7,
  code: '2.7',
  title: 'HTTP/1.1 → HTTP/2 → HTTP/3 (QUIC)',
  subtitle: 'Cuộc tiến hóa 30 năm tăng tốc web: từ xếp hàng nối đuôi trên TCP, ghép kênh song song Multiplexing đến chạy trên UDP với QUIC.',
  minutes: 15,
  level: 'advanced',
  simulator: 'tls-handshake',
  outcomes: [
    'Hiểu giới hạn xếp hàng (HTTP HOL Blocking) và giới hạn 6 kết nối song song của HTTP/1.1',
    'Hiểu HTTP/2 dùng Binary Framing, Multiplexing và nén Header (HPACK) trên 1 kết nối TCP',
    'Giải thích vì sao HTTP/3 chuyển sang QUIC trên nền UDP để xóa sạch TCP HOL Blocking',
    'Hiểu tính năng Connection Migration giúp chuyển Wi-Fi sang 4G không bị rớt kết nối',
  ],
  nodes: [
    { id: 'mobile', kind: 'phone', label: 'Điện thoại', sublabel: 'Wi-Fi ↔ 4G', x: 160, y: 230 },
    { id: 'pipe', kind: 'router', label: 'Kênh truyền', sublabel: 'TCP vs QUIC/UDP', x: 500, y: 230 },
    { id: 'edge', kind: 'cdn', label: 'CDN / Server', sublabel: 'h1 · h2 · h3', x: 840, y: 230 },
  ],
  edges: [
    { from: 'mobile', to: 'pipe', label: 'Đa luồng' },
    { from: 'pipe', to: 'edge', label: 'Song song' },
  ],
  steps: [
    {
      title: 'HTTP/1.1 (1997): Nhanh hơn nhờ Keep-Alive, nhưng phải xếp hàng từng file!',
      shortTitle: 'HTTP/1.1',
      phase: 'problem',
      body: 'Trong `HTTP/1.1`, trên 1 kết nối TCP, Request #2 phải **chờ Request #1 tải xong hoàn toàn** mới được gửi. Để lách luật, trình duyệt mở **6 kết nối TCP song song** — nhưng tải 60 ảnh vẫn bị tắc hàng đợi và gửi lặp đi lặp lại Headers rất tốn băng thông.',
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['pipe'],
      packets: [
        { from: 'mobile', to: 'edge', type: 'request', label: 'Req #1 (chặn đường...)' },
        { from: 'edge', to: 'mobile', type: 'response', label: 'Xong #1 mới tới #2' },
      ],
      metrics: { 'Số kết nối TCP': '6 / domain', 'Định dạng': 'Văn bản (Text)' },
    },
    {
      title: 'HTTP/2 (2015): Ghép kênh Multiplexing + Nén Header HPACK!',
      shortTitle: 'HTTP/2',
      phase: 'solution',
      body: '`HTTP/2` đổi từ chữ sang **khung nhị phân (Binary Frames)** và bật `Multiplexing`: 50 file CSS, JS, ảnh được cắt thành frame nhỏ có mã luồng (`Stream 1, 2, 3...`) chạy **song song xen kẽ trên duy nhất 1 kết nối TCP**! Kèm nén Header **HPACK** giúp không gửi lặp Cookie/User-Agent.',
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['pipe'],
      packets: [
        { from: 'mobile', to: 'edge', type: 'request', label: 'Stream #1 + #2 + #3 song song!' },
        { from: 'edge', to: 'mobile', type: 'response', label: 'Frame #2, #1, #3 về cùng lúc' },
      ],
      metrics: { 'Số kết nối TCP': 'Chỉ 1!', 'Nén Header': 'HPACK' },
    },
    {
      title: 'Điểm yếu ẩn của HTTP/2: 1 gói TCP rớt → cả 50 luồng cùng đứng hình!',
      shortTitle: 'Bẫy TCP HOL',
      phase: 'problem',
      body: 'Vì tất cả 50 luồng HTTP/2 chạy chung **1 kết nối TCP duy nhất**, khi đi trên mạng 4G yếu bị rớt chỉ 1 gói tin của Stream #1, tầng TCP ở bên dưới chặn luôn cả Stream #2..#50 chờ gửi lại gói đó! Trên mạng mất gói > 2%, HTTP/2 đôi khi còn chậm hơn HTTP/1.1!',
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['pipe'],
      packets: [{ from: 'edge', to: 'mobile', type: 'lost', label: '1 gói TCP rớt → tắc cả 50 luồng!' }],
      metrics: { 'Nút thắt': 'TCP Head-of-Line Blocking' },
    },
    {
      title: 'HTTP/3 (2022): Chạy trên QUIC (UDP) — tách luồng độc lập 100%!',
      shortTitle: 'HTTP/3 QUIC',
      phase: 'solution',
      body: '`HTTP/3` bỏ TCP, xây giao thức `QUIC` ngay trên `UDP` tích hợp sẵn `TLS 1.3` (bắt tay chỉ còn **1 RTT tổng cộng**, thay vì 1 TCP + 1 TLS!). Quan trọng nhất: mỗi luồng độc lập nhau — Stream #1 rớt gói thì Stream #2, #3 vẫn chạy vèo vèo!',
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['edge'],
      packets: [
        { from: 'mobile', to: 'edge', type: 'lost', label: 'Stream #1 rớt (tự gửi lại)' },
        { from: 'edge', to: 'mobile', type: 'response', label: 'Stream #2, #3 vẫn tới bình thường ✓' },
      ],
      metrics: { 'Giao vận': 'QUIC (UDP/443)', 'Bắt tay': '1 RTT (hoặc 0-RTT!)' },
    },
    {
      title: 'Siêu năng lực di động: Connection Migration (Đổi Wi-Fi → 4G không đứt!)',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'TCP định danh bằng IP → bước ra khỏi nhà đổi từ Wi-Fi sang 4G là đứt kết nối phải bắt tay lại từ đầu. `QUIC` định danh bằng **Connection ID** → điện thoại đổi IP mà video YouTube vẫn chạy mượt không khựng một giây nào!',
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['mobile'],
      packets: [
        { from: 'mobile', to: 'edge', type: 'event', label: 'Wi-Fi → 4G (Giữ nguyên ConnID!)' },
        { from: 'edge', to: 'mobile', type: 'response', label: 'Video không hề đứng hình ✓' },
      ],
      metrics: { 'Bật ở đâu?': 'DevTools → cột Protocol (h2, h3)' },
    },
  ],
  theory: {
    intro:
      'Ngữ nghĩa của HTTP (GET/POST, Status Code, Headers) gần như giữ nguyên suốt 30 năm — điều thay đổi ngoạn mục từ `HTTP/1.1` → `HTTP/2` → `HTTP/3` chính là **cách đóng gói và vận chuyển gói tin bên dưới** để web ngày càng nhanh hơn trên điện thoại di động.',
    beginnerAnalogy: {
      headline: '3 phiên bản HTTP giống như 3 đời trạm thu phí cao tốc!',
      story:
        '- **HTTP/1.1 (1 làn thu phí cũ):** Xe sau phải đợi xe trước trả tiền xong mới được chạy qua. Muốn nhanh hơn phải mở 6 trạm nhỏ song song nhưng tốn đất và xe nào cũng phải đọc lại giấy tờ từ đầu.\n- **HTTP/2 (1 tàu hỏa siêu tốc chở chung 50 toa hàng — `Multiplexing`):** Hàng của 50 khách đi chung 1 đoàn tàu chạy siêu mượt, giấy tờ trùng lặp được viết tắt gọn (`HPACK`). **Nhưng** nếu toa số 1 bị tuột bánh (mất 1 gói TCP), cả đoàn tàu 50 toa phải dừng lại chờ!\n- **HTTP/3 / QUIC (50 chiếc xe máy chạy tự do trên cao tốc riêng):** Mỗi luồng dữ liệu là 1 chiếc xe máy độc lập. Xe #1 thủng lốp thì 49 xe kia cứ phóng thẳng tới đích! Hơn nữa mỗi xe gắn **biển số định danh riêng (`Connection ID`)** nên đang đi từ làn Wi-Fi rẽ sang làn 4G vẫn không cần quay lại cổng mua vé lại!',
      mapping: [
        { realLife: 'Mở 6 làn riêng, mỗi làn 1 xe qua lần lượt', techConcept: '`HTTP/1.1` (Keep-Alive)', meaning: 'Đơn giản, dạng văn bản, nhưng bị xếp hàng nối đuôi trên từng kết nối TCP.' },
        { realLife: '50 toa hàng đi chung 1 đoàn tàu siêu tốc', techConcept: '`HTTP/2` (`Multiplexing` + HPACK)', meaning: 'Tải song song hàng chục file trên đúng 1 kết nối TCP, nhưng vẫn kẹt nếu mất 1 gói TCP.' },
        { realLife: '50 xe máy độc lập có biển số gắn liền dù đổi làn', techConcept: '`HTTP/3` (`QUIC` trên UDP)', meaning: 'Xóa sạch TCP HOL Blocking, gộp bắt tay còn 1 RTT, đổi Wi-Fi ↔ 4G không rớt kết nối.' },
      ],
    },
    sections: [
      {
        heading: 'Bảng so sánh toàn diện HTTP/1.1 · HTTP/2 · HTTP/3',
        paragraphs: ['Các website lớn như Google, YouTube, Cloudflare, Facebook hiện đã chạy mặc định `h3` (HTTP/3) và tự lùi về `h2` nếu mạng chặn UDP/443:'],
        table: {
          headers: ['Đặc điểm', 'HTTP/1.1', 'HTTP/2 (h2)', 'HTTP/3 (h3)'],
          rows: [
            ['Giao vận bên dưới', 'TCP', 'TCP', '**QUIC (UDP/443)**'],
            ['Định dạng khung', 'Văn bản (Text)', 'Nhị phân (Binary)', 'Nhị phân (Binary)'],
            ['Ghép kênh song song', 'Không (mở 6 kết nối TCP)', 'Có (trên 1 TCP)', 'Có (các luồng độc lập)'],
            ['Nén Header', 'Không', 'HPACK', 'QPACK'],
            ['TCP HOL Blocking', 'Có', 'Vẫn còn ở tầng TCP', '**Đã loại bỏ hoàn toàn ✓**'],
            ['Đổi Wi-Fi ↔ 4G (Migration)', 'Đứt kết nối', 'Đứt kết nối', '**Giữ nguyên kết nối ✓**'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Mạng công ty / Firewall chặn cổng UDP/443 làm HTTP/3 không chạy được',
        scenario: 'Nhiều tường lửa doanh nghiệp cũ chỉ cho phép TCP/443 và chặn toàn bộ gói UDP ra ngoài.',
        impact: 'Nếu chỉ chạy thuần HTTP/3 thì người dùng trong văn phòng không vào được web!',
        mitigation: 'Trình duyệt luôn dùng cơ chế **Fallback tự động** (qua header `Alt-Svc: h3=":443"` hoặc đua kết nối): nếu UDP/443 bị chặn, tự động lùi mượt về HTTP/2 trên TCP/443 trong tích tắc.',
      },
      {
        title: 'Áp dụng mẹo tối ưu lỗi thời của HTTP/1.1 (Domain Sharding) lên HTTP/2',
        scenario: 'Chia ảnh sang 4 tên miền `img1.shop.vn`, `img2.shop.vn`, `img3.shop.vn`, `img4.shop.vn` để vượt giới hạn 6 kết nối của HTTP/1.1.',
        impact: 'Khi nâng lên HTTP/2, việc tách domain lại **phản tác dụng** vì buộc trình duyệt phải tốn thêm 4 lần DNS + TCP + TLS thay vì gộp chung 1 kết nối HTTP/2 duy nhất!',
        mitigation: 'Với HTTP/2 & HTTP/3, gộp tài nguyên về ít domain nhất có thể để tận dụng tối đa Multiplexing.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Biết trang web đang dùng HTTP phiên bản mấy',
        junior: 'Không để ý, nghĩ trang nào cũng giống nhau.',
        senior: 'Bật ngay cột **Protocol** trong Chrome DevTools tab Network để kiểm chứng xem CDN/Nginx đã bật `h2` / `h3` thành công hay chưa.',
      },
    ],
    myths: [
      {
        myth: 'Muốn nâng cấp website lên HTTP/2 hoặc HTTP/3 phải viết lại toàn bộ code Frontend & Backend.',
        truth:
          'Không cần sửa 1 dòng code nghiệp vụ nào! Chỉ cần bật cấu hình ở tầng Reverse Proxy / CDN (Nginx, Cloudflare, Vercel) là khách hàng lập tức hưởng tốc độ `h2`/`h3`.',
      },
    ],
    references: [
      { label: 'RFC 9113 — HTTP/2', url: 'https://datatracker.ietf.org/doc/html/rfc9113' },
      { label: 'RFC 9114 — HTTP/3', url: 'https://datatracker.ietf.org/doc/html/rfc9114' },
    ],
  },
  realWorld: [
    {
      app: 'YouTube trên điện thoại',
      tag: 'QUIC Connection Migration',
      title: 'Bước từ nhà ra sân (Wi-Fi chuyển sang 4G) mà video không hề quay vòng',
      story:
        'YouTube chạy mặc định trên `HTTP/3 (QUIC)`. Khi điện thoại mất Wi-Fi và nhận IP mới của 4G Viettel, gói tin vẫn mang nguyên `Connection ID` cũ nên server Google nhận ra ngay phiên xem video của bạn và bơm tiếp khung hình mà không phải bắt tay lại từ đầu!',
      takeaway: 'HTTP/3 được sinh ra cho kỷ nguyên điện thoại di động hay di chuyển.',
    },
  ],
  lab: {
    summary: 'Bật cột `Protocol` trong Chrome DevTools để tự tay kiểm tra YouTube, Google và VNExpress đang chạy `h2` hay `h3`, kết hợp chạy lệnh trong Terminal.',
    tools: ['Chrome DevTools', 'Terminal', 'curl.exe'],
    steps: [
      {
        title: 'Bật cột Protocol trong Chrome DevTools',
        instruction: 'Mở tab Network (F12) → bấm **Chuột phải vào dòng tiêu đề cột** (`Name`, `Status`, `Type`...) → tích chọn **Protocol** → truy cập `https://youtube.com` hoặc `https://google.com`.',
        expectedOutput: 'Cột Protocol hiện `h3` (HTTP/3) hoặc `h2` (HTTP/2)!',
      },
      {
        title: 'Kiểm tra hỗ trợ HTTP/2 bằng curl.exe -v',
        instruction: 'Chạy lệnh dưới trong Terminal để xem quá trình thương lượng ALPN chọn HTTP/2.',
        command: 'curl.exe -v https://google.com',
      },
    ],
    reflectionQuestions: [
      'Tại sao `HTTP/2` chạy trên 1 kết nối TCP duy nhất lại vẫn bị ảnh hưởng nặng khi mạng 4G có tỉ lệ mất gói cao?',
      'Làm sao `HTTP/3` vừa chạy trên `UDP` mà vẫn đảm bảo truyền file HTML/JSON chính xác 100% không mất byte nào?',
    ],
  },
  quiz: [
    {
      id: 'm2-07-q1',
      kind: 'single',
      prompt: 'Tính năng đột phá nhất của `HTTP/2` giúp tải song song hàng chục file trên duy nhất 1 kết nối TCP là gì?',
      options: ['Domain Sharding', 'Multiplexing (Ghép kênh bằng Binary Frames)', 'Gửi file qua Email', 'Tắt mã hóa HTTPS'],
      correctIndex: 1,
      explanation: 'Multiplexing cắt các request/response thành frame nhị phân gắn Stream ID đi xen kẽ trên cùng 1 kết nối.',
    },
    {
      id: 'm2-07-q2',
      kind: 'single',
      prompt: '`HTTP/3` chạy trên giao thức giao vận nào bên dưới?',
      options: ['TCP truyền thống', 'QUIC (xây trên nền UDP cổng 443)', 'ICMP (ping)', 'SMTP'],
      correctIndex: 1,
      explanation: 'HTTP/3 sử dụng giao thức QUIC chạy trên UDP để tránh TCP Head-of-Line Blocking và rút ngắn bắt tay.',
    },
    {
      id: 'm2-07-q3',
      kind: 'single',
      prompt: 'Tính năng nào của `QUIC` (HTTP/3) giúp điện thoại chuyển từ Wi-Fi sang 4G mà kết nối không bị đứt?',
      options: ['HPACK', 'Connection Migration (dùng Connection ID độc lập với IP)', 'Keep-Alive', 'DNS Prefetch'],
      correctIndex: 1,
      explanation: 'QUIC nhận diện kết nối bằng Connection ID thay vì bộ 4 (IP, Port) như TCP nên đổi IP vẫn giữ nguyên phiên.',
    },
    {
      id: 'm2-07-q4',
      kind: 'incident',
      context: 'Một trang báo cũ vừa bật HTTP/2 trên Cloudflare nhưng vẫn giữ kỹ thuật cũ tách ảnh ra 6 subdomain (`img1..img6.bao.vn`) khiến thời gian tải lần đầu tăng thêm thay vì giảm.',
      prompt: 'Vì sao tách nhiều subdomain lại phản tác dụng trên HTTP/2?',
      options: [
        'Vì HTTP/2 chỉ hỗ trợ tối đa 1 tấm ảnh',
        'Vì mỗi subdomain buộc trình duyệt phải thực hiện lại DNS + TCP + TLS riêng, phá hỏng ưu điểm Multiplexing trên 1 kết nối',
        'Vì subdomain không chạy được HTTPS',
        'Vì Cloudflare cấm dùng ảnh',
      ],
      correctIndex: 1,
      explanation: 'Domain Sharding là mẹo lách giới hạn 6 kết nối của HTTP/1.1; lên HTTP/2 nên gộp chung domain để tái sử dụng 1 kết nối duy nhất.',
    },
    {
      id: 'm2-07-q5',
      kind: 'single',
      prompt: 'Trong Chrome DevTools cột Protocol, ký hiệu `h3` đại diện cho giao thức nào?',
      options: ['HTML phiên bản 3', 'HTTP/3 (QUIC)', 'HTTPS cổng 3', 'Header 3'],
      correctIndex: 1,
      explanation: '`http/1.1`, `h2`, `h3` lần lượt là ký hiệu của HTTP/1.1, HTTP/2 và HTTP/3.',
    },
  ],
  interview: [
    {
      question: 'Tại sao việc triển khai HTTP/3 không làm đứt truy cập đối với những mạng doanh nghiệp chặn UDP/443?',
      answer:
        'Server quảng bá khả năng hỗ trợ HTTP/3 qua header `Alt-Svc: h3=":443"` (hoặc bản ghi DNS HTTPS). Trình duyệt thử kết nối QUIC song song hoặc dự phòng với TCP — nếu UDP bị chặn, nó tự động chạy mượt trên HTTP/2 (TCP/443) mà người dùng không hề hay biết.',
    },
  ],
  deliverable: {
    title: 'Đề xuất nâng cấp giao thức HTTP cho một app xem tin tức có 80% người dùng chạy 4G di động',
    brief: `Một trang tin tức hiện đang chạy HTTP/1.1 trên 1 server gốc (chưa có CDN), tách ảnh sang 4 subdomain. Hãy viết đề xuất 3 bước nâng cấp ngắn gọn cho Tech Lead, giải thích rõ **tại sao** mỗi bước lại cải thiện tốc độ trên mạng 4G di động.`,
    rubric: [
      '35% Đề xuất bật HTTP/2 + HTTP/3 (QUIC) qua CDN/Nginx và giải thích đúng lợi ích trên 4G (xóa HOL Blocking, Connection Migration, 1-RTT)',
      '35% Bỏ kỹ thuật Domain Sharding (gộp 4 subdomain ảnh lại) để tận dụng tối đa Multiplexing',
      '30% Trình bày súc tích, có cách kiểm chứng bằng cột Protocol trong DevTools',
    ],
    sampleSolution: `- **Bước 1:** Đặt CDN (Cloudflare/CloudFront) có máy chủ biên tại Việt Nam và bật **HTTP/2 + HTTP/3 (QUIC)** (có tự động fallback về h2). *Lý do:* Giảm RTT, xóa TCP Head-of-Line Blocking khi mạng 4G rớt gói và giữ kết nối mượt khi khách di chuyển.\n- **Bước 2:** Gộp 4 subdomain ảnh cũ về 1 domain duy nhất (bỏ Domain Sharding). *Lý do:* Tiết kiệm 3 lần DNS + TCP + TLS thừa thãi.\n- **Bước 3:** Kiểm chứng bằng Chrome DevTools (bật cột \`Protocol\` thấy \`h3\`/\`h2\`) và đo lại chỉ số LCP trên chế độ Slow 4G.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Vì sao trình duyệt trên thực tế chỉ hỗ trợ `HTTP/2` qua `HTTPS` (mã hóa TLS) chứ không bật HTTP/2 trên `http://` thường?',
      expectedPoints: 'Dù chuẩn RFC 9113 có định nghĩa `h2c` (không mã hóa), nhiều thiết bị proxy/firewall cũ trên Internet bị lỗi khi thấy khung nhị phân trên cổng 80. Chạy qua TLS cho phép thương lượng mượt bằng tiện ích **ALPN** trong bắt tay TLS và thúc đẩy bảo mật toàn web.',
    },
  ],
};

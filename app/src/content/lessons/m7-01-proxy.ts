import type { Lesson } from '../../types';

export const m7_01_proxy: Lesson = {
  slug: 'm7-01-proxy',
  module: 7,
  order: 1,
  code: '7.1',
  title: 'Proxy & Reverse Proxy',
  subtitle: 'Hiểu rạch ròi Forward Proxy (đứng trước ẩn Client) vs Reverse Proxy (Nginx đứng trước bảo vệ Server), TLS Termination và header X-Forwarded-For.',
  minutes: 16,
  level: 'intermediate',
  outcomes: [
    'Phân biệt bản chất Forward Proxy (đại diện Client) và Reverse Proxy (đại diện Server)',
    'Giải thích cơ chế TLS Termination (giải mã HTTPS tại Nginx) giúp giảm tải CPU cho backend',
    'Hiểu cách ẩn IP thật, cổng thật của server ứng dụng (Node.js/Java) đằng sau mạng nội bộ',
    'Xử lý đúng header `X-Forwarded-For` và phòng chống lỗ hổng giả mạo IP (IP Spoofing)',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Client (Trình duyệt)', sublabel: 'IP: 14.161.22.9', x: 120, y: 230 },
    { id: 'fproxy', kind: 'router', label: 'Forward Proxy', sublabel: 'Ẩn danh / Lọc Client', x: 310, y: 110 },
    { id: 'nginx', kind: 'lb', label: 'Reverse Proxy (Nginx)', sublabel: 'HTTPS :443 (TLS Term.)', x: 520, y: 230 },
    { id: 'app1', kind: 'server', label: 'Node.js API', sublabel: '10.0.1.11:3000 (HTTP)', x: 830, y: 130 },
    { id: 'app2', kind: 'server', label: 'Python Service', sublabel: '10.0.1.12:8000 (HTTP)', x: 830, y: 330 },
    { id: 'attacker', kind: 'attacker', label: 'Kẻ tấn công', sublabel: 'Quét cổng & DDoS', x: 310, y: 360 },
  ],
  edges: [
    { from: 'browser', to: 'fproxy', label: 'Proxy công ty', dashed: true },
    { from: 'fproxy', to: 'nginx', label: 'Ẩn IP thật Client', dashed: true },
    { from: 'browser', to: 'nginx', label: 'HTTPS :443' },
    { from: 'attacker', to: 'nginx', label: 'Bị chặn / lọc', dashed: true },
    { from: 'nginx', to: 'app1', label: 'HTTP nội bộ /api/*' },
    { from: 'nginx', to: 'app2', label: 'HTTP nội bộ /ai/*' },
  ],
  steps: [
    {
      title: 'Vấn đề: Để thẳng server Node.js/Java lộ mặt ra Internet công cộng!',
      shortTitle: 'Lộ Server',
      phase: 'problem',
      body: 'Nếu mở thẳng cổng `3000` của Node.js ra Internet: kẻ xấu biết rõ IP thật, quét lỗ hổng framework, tấn công Slowloris làm treo tiến trình, và mỗi service lại phải tự gánh cấu hình chứng chỉ SSL/TLS cực kỳ rối rắm.',
      visibleNodes: ['browser', 'attacker', 'app1'],
      highlight: ['attacker', 'app1'],
      packets: [
        { from: 'browser', to: 'app1', type: 'request', label: 'HTTP :3000 (chậm)' },
        { from: 'attacker', to: 'app1', type: 'error', label: 'DDoS & dò cổng :3000' },
      ],
      metrics: { 'Rủi ro': 'Lộ IP & cổng thật', 'SSL/TLS': 'Mỗi app tự cài đặt' },
    },
    {
      title: 'Forward Proxy: Người đại diện đứng phía trước Client',
      shortTitle: 'Forward Proxy',
      phase: 'setup',
      body: '**Forward Proxy** nằm sát phía người dùng (ví dụ mạng công ty, trường học, VPN). Mọi request của Client đi qua Forward Proxy trước rồi mới ra Internet — giúp ẩn IP thật của Client, kiểm soát truy cập web hoặc vượt tường lửa.',
      visibleNodes: ['browser', 'fproxy', 'nginx'],
      highlight: ['fproxy'],
      packets: [
        { from: 'browser', to: 'fproxy', type: 'request', label: 'Nhờ lấy shop.vn giúp' },
        { from: 'fproxy', to: 'nginx', type: 'request', label: 'IP nguồn = Forward Proxy' },
      ],
      metrics: { 'Ai biết Proxy?': 'Client chủ động cấu hình', 'Mục tiêu': 'Bảo vệ / kiểm soát Client' },
    },
    {
      title: 'Reverse Proxy (Nginx): Tấm khiên đứng trước bảo vệ Server',
      shortTitle: 'Reverse Proxy',
      phase: 'solution',
      body: '**Reverse Proxy** (như Nginx, HAProxy, Envoy) nằm sát phía Server. Trình duyệt chỉ biết duy nhất địa chỉ `shop.vn` (Nginx ở cổng `443`), hoàn toàn không hề biết phía sau là Node.js ở `10.0.1.11:3000` hay Python ở `10.0.1.12:8000`!',
      visibleNodes: ['browser', 'nginx', 'app1', 'app2', 'attacker'],
      highlight: ['nginx'],
      packets: [
        { from: 'browser', to: 'nginx', type: 'request', label: 'GET https://shop.vn/api/cart' },
        { from: 'nginx', to: 'app1', type: 'request', label: 'proxy_pass 10.0.1.11:3000' },
        { from: 'attacker', to: 'nginx', type: 'error', label: 'Chặn request độc hại' },
      ],
      metrics: { 'IP Backend': 'Ẩn hoàn toàn trong LAN', 'Định tuyến': '/api → Node, /ai → Python' },
    },
    {
      title: 'TLS Termination: Giải mã HTTPS ngay tại cửa ngõ Nginx',
      shortTitle: 'TLS Term.',
      phase: 'solution',
      body: 'Bắt tay TLS và mã hóa/giải mã AES tốn CPU. Reverse Proxy làm **TLS Termination**: nhận kết nối HTTPS (`:443`) từ Internet, giải mã xong rồi chuyển tiếp bằng HTTP thuần cực nhẹ qua mạng nội bộ riêng tư (VPC) tới backend.',
      visibleNodes: ['browser', 'nginx', 'app1'],
      highlight: ['nginx'],
      packets: [
        { from: 'browser', to: 'nginx', type: 'syn', label: 'HTTPS (mã hóa TLS 1.3)' },
        { from: 'nginx', to: 'app1', type: 'request', label: 'HTTP nội bộ (nhanh, nhẹ)' },
        { from: 'app1', to: 'nginx', type: 'response', label: 'JSON response' },
        { from: 'nginx', to: 'browser', type: 'response', label: 'Mã hóa TLS 1.3 trả về' },
      ],
      metrics: { 'Chứng chỉ SSL': 'Quản lý tập trung 1 chỗ', 'CPU Backend': 'Dành 100% cho nghiệp vụ' },
    },
    {
      title: 'Vấn đề mất IP khách & Header X-Forwarded-For',
      shortTitle: 'X-Forwarded',
      phase: 'solution',
      body: 'Vì Nginx tự mở kết nối TCP mới vào Backend, Node.js nhìn thấy `req.socket.remoteAddress` lúc nào cũng là IP nội bộ của Nginx (`10.0.0.2`)! Do đó Nginx phải gắn thêm header `X-Forwarded-For: 14.161.22.9` và `X-Real-IP` để Backend biết IP thật của khách.',
      visibleNodes: ['browser', 'nginx', 'app1'],
      highlight: ['nginx', 'app1'],
      packets: [
        { from: 'browser', to: 'nginx', type: 'request', label: 'IP thật: 14.161.22.9' },
        { from: 'nginx', to: 'app1', type: 'event', label: 'X-Forwarded-For: 14.161.22.9' },
      ],
      metrics: { 'remoteAddress': '10.0.0.2 (IP Nginx)', 'X-Forwarded-For': '14.161.22.9 (IP khách)' },
    },
    {
      title: 'Tổng kết: Một cửa ngõ sạch đẹp, nhiều sức mạnh đi kèm',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Chỉ cần đặt Nginx làm Reverse Proxy trước ứng dụng, bạn lập tức có: ẩn IP backend, gom nhiều service chung 1 domain, TLS Termination, nén Gzip/Brotli, giới hạn tốc độ (`limit_req`) và phục vụ file tĩnh nhanh gấp nhiều lần Node.js.',
      visibleNodes: ['browser', 'nginx', 'app1', 'app2'],
      highlight: ['nginx'],
      packets: [
        { from: 'browser', to: 'nginx', type: 'request', label: 'HTTPS + Gzip + HTTP/2' },
        { from: 'nginx', to: 'app1', type: 'request', label: '/api/*' },
        { from: 'nginx', to: 'app2', type: 'request', label: '/ai/*' },
      ],
      metrics: { 'Forward Proxy': 'Bảo vệ Client', 'Reverse Proxy': 'Bảo vệ Server' },
    },
  ],
  theory: {
    intro:
      'Gần như không có hệ thống production thực tế nào để ứng dụng Node.js, Python hay Java đón trực tiếp traffic từ Internet. Giữa trình duyệt và code backend của bạn luôn có ít nhất một lớp trung gian mang tên **Reverse Proxy**.',
    beginnerAnalogy: {
      headline: 'Forward Proxy giống "trợ lý đi mua hộ", còn Reverse Proxy giống "quầy lễ tân tập đoàn"!',
      story:
        '- **Forward Proxy (Trợ lý của bạn)**: Bạn không muốn chủ cửa hàng biết mặt mình (hoặc bố mẹ muốn kiểm tra xem bạn mua gì). Bạn nhờ anh trợ lý ra cửa hàng mua đồ hộ. Chủ cửa hàng chỉ thấy mặt anh trợ lý — **ẩn danh tính người mua (Client)**.\n- **Reverse Proxy (Quầy lễ tân tập đoàn)**: Bạn gọi vào hotline duy nhất của một tập đoàn lớn (`shop.vn`). Cô lễ tân (Nginx) nghe máy, kiểm tra xem bạn có phải kẻ quấy rối không, giải mã yêu cầu, rồi chuyển nội bộ đúng phòng Kế toán (`/api/billing`) hay phòng Giao vận (`/api/shipping`). Bạn **không bao giờ biết số điện thoại cá nhân hay vị trí bàn làm việc của từng nhân viên bên trong (Server)**!\n- **Header `X-Forwarded-For`**: Khi cô lễ tân chuyển cuộc gọi vào phòng bên trong, màn hình máy nội bộ chỉ hiện "Cuộc gọi từ quầy lễ tân". Cô ấy phải nhắn kèm mảnh giấy: *"Đây là cuộc gọi chuyển tiếp từ anh Minh số 0901..."* để nhân viên biết ai đang gọi thật sự.',
      mapping: [
        { realLife: 'Anh trợ lý đi mua hàng hộ bạn', techConcept: 'Forward Proxy', meaning: 'Đứng phía Client, ẩn IP thật của Client hoặc lọc trang web nhân viên được vào.' },
        { realLife: 'Quầy lễ tân tập đoàn tiếp khách & nối máy nội bộ', techConcept: 'Reverse Proxy (Nginx / Envoy)', meaning: 'Đứng phía Server, ẩn IP/cổng backend, định tuyến URL và chặn tấn công.' },
        { realLife: 'Lễ tân dịch tiếng Anh sang tiếng Việt cho nhân viên', techConcept: 'TLS Termination', meaning: 'Proxy giải mã HTTPS bên ngoài, truyền HTTP nhẹ nhàng trong mạng nội bộ.' },
        { realLife: 'Mảnh giấy ghi số điện thoại thật của khách', techConcept: 'Header `X-Forwarded-For` / `X-Real-IP`', meaning: 'Giúp backend biết IP thật của người dùng thay vì IP nội bộ của Proxy.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh trực diện Forward Proxy vs Reverse Proxy',
        paragraphs: [
          'Nhiều lập trình viên hay nhầm lẫn hai khái niệm này vì cả hai đều là máy chủ trung gian chuyển tiếp gói tin. Điểm khác biệt cốt lõi nằm ở câu hỏi: **Nó đang đại diện và che giấu cho ai?**',
        ],
        table: {
          headers: ['Tiêu chí', 'Forward Proxy', 'Reverse Proxy'],
          rows: [
            ['Đứng về phía nào?', 'Phía **Client** (mạng LAN công ty, trường học, máy cá nhân)', 'Phía **Server** (trong Data Center / Cloud VPC)'],
            ['Che giấu ai?', 'Ẩn danh tính & IP thật của **Client** khỏi Internet', 'Ẩn IP thật, số lượng & kiến trúc **Server** khỏi Client'],
            ['Ai cấu hình?', 'Client chủ động cài proxy trong OS/Trình duyệt', 'Client không hề biết; hệ thống Server tự bố trí'],
            ['Công dụng tiêu biểu', 'Chặn web đen/Facebook ở công ty, vượt tường lửa, cache truy cập chung', 'TLS Termination, định tuyến path, nén Gzip, cân bằng tải, WAF chống DDoS'],
            ['Phần mềm phổ biến', 'Squid, Tinyproxy, Charles Proxy, VPN Gateway', 'Nginx, HAProxy, Caddy, Envoy, Traefik'],
          ],
        },
      },
      {
        heading: 'Cấu hình Nginx Reverse Proxy chuẩn Production (kèm TLS & Forwarded Headers)',
        paragraphs: [
          'Dưới đây là một file cấu hình Nginx thực tế làm nhiệm vụ TLS Termination, nén dữ liệu và chuyển tiếp đúng thông tin IP/giao thức gốc xuống ứng dụng Node.js chạy nội bộ ở `127.0.0.1:3000`:',
        ],
        code: {
          language: 'nginx',
          caption: '/etc/nginx/sites-available/shop.vn.conf',
          content: `server {
    listen 443 ssl http2;
    server_name shop.vn;

    # 1. TLS Termination tập trung tại Nginx
    ssl_certificate     /etc/letsencrypt/live/shop.vn/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/shop.vn/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;

    # 2. Chuyển tiếp /api/* vào Node.js nội bộ (không mở cổng 3000 ra ngoài!)
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;

        # Giữ nguyên thông tin gốc cho Backend
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeout chống treo worker nếu backend chậm
        proxy_connect_timeout 5s;
        proxy_read_timeout    30s;
    }
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Giả mạo IP qua header X-Forwarded-For (IP Spoofing)',
        scenario: 'Kẻ tấn công tự gửi request kèm header `X-Forwarded-For: 127.0.0.1` nhằm vượt qua Rate Limit hoặc giả làm IP quản trị nội bộ.',
        impact: 'Nginx nối thêm IP thật vào cuối thành `127.0.0.1, 203.0.113.55`. Nếu backend lấy phần tử đầu tiên (bên trái) để làm IP khách thì lập tức bị lừa!',
        mitigation: 'Chỉ tin cậy số bước hop cố định (`app.set("trust proxy", 1)` trong Express) để lấy IP từ **phải sang trái** do chính Reverse Proxy đáng tin cậy gắn vào, hoặc dùng `X-Real-IP` được Nginx ghi đè bằng `$remote_addr`.',
      },
      {
        title: 'Mất kết nối WebSocket hoặc sai link Redirect HTTP/HTTPS',
        scenario: 'Backend tưởng kết nối đang là `http://` (vì Nginx gọi vào bằng HTTP nội bộ) nên trả redirect `302 Location: http://shop.vn/login`, hoặc Nginx mặc định dùng HTTP/1.0 khiến WebSocket handshake thất bại.',
        impact: 'Trình duyệt bị vòng lặp redirect vô tận (`ERR_TOO_MANY_REDIRECTS`) hoặc tính năng chat realtime không kết nối được.',
        mitigation: 'Luôn gửi `X-Forwarded-Proto $scheme`, bật `proxy_http_version 1.1` và cấu hình thêm header `Upgrade` + `Connection "upgrade"` cho route WebSocket.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách triển khai HTTPS cho ứng dụng Node.js',
        junior: 'Đọc file `cert.pem` và `key.pem` ngay trong code `https.createServer()` của Node.js rồi chạy bằng quyền `root` để chiếm cổng `443`.',
        senior: 'Chạy Node.js dưới quyền user thường ở cổng `127.0.0.1:3000` (chỉ lắng nghe loopback), giao toàn bộ cổng `80/443`, TLS Termination và gia hạn chứng chỉ cho Nginx/Caddy.',
      },
      {
        topic: 'Xử lý upload file dung lượng lớn hoặc client mạng yếu (Slow Client)',
        junior: 'Để client mạng 3G yếu đổ thẳng byte từng giọt vào app server, giữ nghẽn thread/worker của Python/Java suốt 60 giây.',
        senior: 'Bật **Proxy Buffering** trên Nginx: Nginx nhận và gom trọn request từ client chậm (nhờ kiến trúc event-driven tốn cực ít RAM), gom xong mới đẩy vèo trong 2 ms vào backend xử lý rồi giải phóng backend ngay.',
      },
    ],
    myths: [
      {
        myth: 'Thêm một lớp Reverse Proxy ở giữa chắc chắn sẽ làm website chậm đi đáng kể.',
        truth:
          'Độ trễ mạng nội bộ từ Nginx sang Backend chỉ khoảng **0.2–0.5 ms**. Ngược lại, nhờ HTTP/2 multiplexing, giữ kết nối keep-alive, nén Brotli/Gzip và phục vụ file tĩnh từ RAM/disk, Reverse Proxy thường làm website **nhanh hơn và chịu tải gấp nhiều lần**!',
      },
      {
        myth: 'Reverse Proxy và Load Balancer là hai thứ hoàn toàn khác nhau.',
        truth:
          'Mọi HTTP Load Balancer đều là Reverse Proxy có thêm chức năng phân phối request tới nhiều backend server. Ví dụ, Nginx vừa làm Reverse Proxy cho 1 server, vừa làm Load Balancer cho 10 server.',
      },
    ],
    references: [
      { label: 'Nginx Docs — NGINX Reverse Proxy', url: 'https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/' },
      { label: 'MDN — X-Forwarded-For Header', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Forwarded-For' },
      { label: 'RFC 7239 — Forwarded HTTP Extension', url: 'https://datatracker.ietf.org/doc/html/rfc7239' },
    ],
  },
  realWorld: [
    {
      app: 'Tiki / Shopee / Hệ thống ngân hàng VN',
      tag: 'Bảo vệ & gom dịch vụ',
      title: 'Một tên miền duy nhất phục vụ hàng chục dịch vụ khác ngôn ngữ phía sau',
      story:
        'Khi bạn mở web thương mại điện tử, `/products` có thể do Go xử lý, `/search` chạy Elasticsearch/Java, `/recommendations` chạy Python AI. Nhờ lớp Reverse Proxy (Nginx/Envoy) đứng ngoài cùng, trình duyệt chỉ cần bắt tay TLS đúng 1 lần duy nhất tới cùng 1 domain, không gặp rắc rối CORS và không bao giờ lộ hạ tầng nội bộ.',
      takeaway: 'Reverse Proxy biến một tập hợp nhiều máy chủ phức tạp phía sau thành một mặt tiền duy nhất, an toàn và mượt mà.',
    },
  ],
  lab: {
    summary: 'Kiểm tra header Reverse Proxy thực tế trên Internet bằng `curl` và tự cấu hình một Nginx Reverse Proxy mẫu trỏ vào server Node.js cục bộ.',
    tools: ['Terminal', 'curl', 'Nginx (hoặc Docker)'],
    steps: [
      {
        title: 'Quan sát header nhận diện Reverse Proxy của một website thực tế',
        instruction: 'Dùng `curl -I` để xem lớp proxy đứng trước một trang web lớn (thường hiện `server: nginx` hoặc `cloudflare`).',
        command: 'curl.exe -I https://vnexpress.net',
        expectedOutput: 'HTTP/2 200\nserver: nginx ...',
        tip: 'Để ý nhiều hệ thống cố tình ẩn phiên bản (ví dụ chỉ ghi `server: nginx` thay vì `nginx/1.24.0`) bằng lệnh `server_tokens off;` để tránh lộ lỗ hổng CVE.',
      },
      {
        title: 'Thử nghiệm hành vi X-Forwarded-For khi giả mạo header',
        instruction: 'Gửi thử một header `X-Forwarded-For` tự bịa tới dịch vụ echo công cộng để thấy chuỗi IP được nối thêm từ trái sang phải.',
        command: 'curl.exe -s -H "X-Forwarded-For: 1.2.3.4" https://httpbin.org/headers',
        expectedOutput: '"X-Forwarded-For": "1.2.3.4, <IP_THAT_CUA_BAN>"',
        tip: 'Hãy nhìn cách Reverse Proxy của httpbin nối IP thật của bạn vào CUỐI chuỗi — đây là lý do backend phải đọc từ phải sang trái theo số proxy tin cậy.',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong mạng nội bộ (VPC), nhiều hệ thống chấp nhận giao tiếp HTTP thuần giữa Nginx và Backend, nhưng trong ngân hàng chuẩn PCI-DSS lại yêu cầu mã hóa cả đoạn này (re-encryption / mTLS)?',
      'Nếu bạn quên cấu hình `proxy_set_header Host $host;`, điều gì sẽ xảy ra khi một Nginx phục vụ nhiều tên miền (Virtual Host)?',
    ],
  },
  quiz: [
    {
      id: 'm7-01-q1',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi nhất giữa Forward Proxy và Reverse Proxy là gì?',
      options: [
        'Forward Proxy chạy trên Windows, Reverse Proxy chạy trên Linux',
        'Forward Proxy đứng đại diện phía Client (ẩn/lọc Client), còn Reverse Proxy đứng đại diện phía Server (ẩn/bảo vệ Server)',
        'Forward Proxy chỉ hỗ trợ HTTP, Reverse Proxy chỉ hỗ trợ HTTPS',
        'Forward Proxy nhanh hơn Reverse Proxy gấp 10 lần',
      ],
      correctIndex: 1,
      explanation: 'Forward Proxy đại diện cho phía người dùng (client-side), còn Reverse Proxy đại diện cho cụm máy chủ (server-side).',
    },
    {
      id: 'm7-01-q2',
      kind: 'single',
      prompt: 'TLS Termination tại Reverse Proxy mang lại lợi ích trực tiếp nào sau đây?',
      options: [
        'Không cần mua hay cài bất kỳ chứng chỉ SSL nào nữa',
        'Tập trung quản lý chứng chỉ SSL tại 1 điểm và giảm tải CPU mã hóa/giải mã cho các server ứng dụng phía sau',
        'Tự động sửa các lỗi bảo mật SQL Injection trong code backend',
        'Cho phép trình duyệt gửi mật khẩu không cần mã hóa qua Internet',
      ],
      correctIndex: 1,
      explanation: 'Reverse Proxy đảm nhận bắt tay TLS và mã hóa với Internet, giúp quản lý chứng chỉ tập trung và giải phóng CPU cho ứng dụng backend.',
    },
    {
      id: 'm7-01-q3',
      kind: 'incident',
      context: 'Một hệ thống đặt Rate Limit 100 request/phút theo IP trong Express.js đứng sau 1 lớp Nginx. Sau khi triển khai, 1 người dùng gọi quá giới hạn khiến TOÀN BỘ khách hàng cả nước đều bị chặn 429 Too Many Requests!',
      prompt: 'Nguyên nhân gốc rễ nào gây ra sự cố nghiêm trọng này?',
      options: [
        'Do Nginx không hỗ trợ Express.js',
        'Do Express chưa bật `trust proxy` nên mọi request đều bị nhận diện chung 1 IP duy nhất là `127.0.0.1` (IP của Nginx)',
        'Do hết chứng chỉ SSL',
        'Do trình duyệt xóa mất Cookie',
      ],
      correctIndex: 1,
      explanation: 'Khi đứng sau Reverse Proxy, kết nối TCP tới Express luôn xuất phát từ IP của Nginx (`127.0.0.1`). Nếu không tin cậy `X-Forwarded-For`/`X-Real-IP`, tất cả user bị gom chung 1 bucket Rate Limit!',
    },
    {
      id: 'm7-01-q4',
      kind: 'single',
      prompt: 'Kẻ tấn công gửi request kèm header giả `X-Forwarded-For: 10.0.0.1` đi qua 1 Reverse Proxy Nginx. Chuỗi `X-Forwarded-For` backend nhận được là `10.0.0.1, 113.190.45.8`. IP thật của kẻ tấn công là địa chỉ nào?',
      options: [
        '10.0.0.1',
        '113.190.45.8 (phần tử bên phải do chính Nginx đáng tin cậy gắn thêm)',
        'Cả hai đều là IP thật',
        'Không thể xác định được trong mọi trường hợp',
      ],
      correctIndex: 1,
      explanation: 'Reverse Proxy nối IP kết nối TCP thật vào cuối danh sách. Đọc phần tử đầu tiên bên trái sẽ dính bẫy IP Spoofing.',
    },
    {
      id: 'm7-01-q5',
      kind: 'single',
      prompt: 'Vì sao các kỹ sư hạn chế không mở trực tiếp cổng `3000` của Node.js ra Internet (0.0.0.0:3000) khi đã có Nginx ở cùng máy chủ?',
      options: [
        'Vì Node.js không mở được cổng trên Linux',
        'Để ngăn kẻ tấn công đi vòng qua Nginx (bypass WAF, Rate Limit, HTTPS) và đánh trực tiếp vào ứng dụng backend',
        'Vì cổng 3000 không truyền được JSON',
        'Vì DNS chỉ phân giải được cổng 3000',
      ],
      correctIndex: 1,
      explanation: 'Backend nên chỉ lắng nghe trên `127.0.0.1:3000` (hoặc mạng nội bộ bị khóa Firewall) để ép 100% traffic bắt buộc đi qua tấm khiên Reverse Proxy.',
    },
  ],
  interview: [
    {
      question: 'Tại sao Nginx xử lý hàng chục nghìn kết nối đồng thời làm Reverse Proxy tốt hơn nhiều so với việc để thẳng một server đa luồng truyền thống đón client?',
      answer:
        'Nginx dùng kiến trúc **asynchronous event-driven (non-blocking I/O với `epoll`/`kqueue`)** với rất ít worker process cố định (thường bằng số nhân CPU), tiêu tốn chỉ vài KB RAM mỗi kết nối. Nhờ đó Nginx hấp thụ rất tốt các client mạng di động chậm (Slow Client) trước khi đẩy request gọn gàng vào backend.',
    },
    {
      question: 'Sự khác nhau giữa header `X-Real-IP` và `X-Forwarded-For` là gì?',
      answer:
        '`X-Real-IP` chỉ chứa một địa chỉ IP duy nhất (thường là `$remote_addr` tại proxy biên). Trong khi đó `X-Forwarded-For` là một danh sách phân tách bằng dấu phẩy lưu lại toàn bộ chuỗi các hop mà request đi qua (Client → CDN → LB → Nginx).',
    },
  ],
  deliverable: {
    title: 'Thiết kế cấu hình Nginx Reverse Proxy cho hệ thống 2 dịch vụ + chống lộ cổng nội bộ',
    brief: `Bạn có 1 máy chủ Linux chạy:
- Ứng dụng Web API Node.js ở \`127.0.0.1:4000\` (đường dẫn \`/api/\`)
- Dịch vụ Realtime WebSocket ở \`127.0.0.1:5000\` (đường dẫn \`/ws/\`)
Hãy viết đoạn cấu hình \`server {}\` của Nginx nhận HTTPS ở cổng 443 cho domain \`app.example.vn\`, truyền đủ header gốc (\`Host\`, \`X-Real-IP\`, \`X-Forwarded-For\`, \`X-Forwarded-Proto\`) và hỗ trợ nâng cấp WebSocket cho \`/ws/\`.`,
    rubric: [
      '30% Cấu hình đúng `listen 443 ssl` và định tuyến tách biệt `/api/` vs `/ws/`',
      '35% Có đủ 4 header truyền thông tin gốc (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`)',
      '35% Cấu hình đúng `proxy_http_version 1.1`, `Upgrade $http_upgrade`, `Connection "upgrade"` cho `/ws/`',
    ],
    sampleSolution: `\`\`\`nginx
server {
    listen 443 ssl http2;
    server_name app.example.vn;

    ssl_certificate     /etc/letsencrypt/live/app.example.vn/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.example.vn/privkey.pem;

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /ws/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade           $http_upgrade;
        proxy_set_header Connection        "upgrade";
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
\`\`\``,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Hệ thống của bạn đi qua Cloudflare → AWS ALB → Nginx → Node.js. Nếu lập trình viên cấu hình `trust proxy = true` (tin tất cả các hop) thì lỗ hổng nào lập tức xuất hiện?',
      expectedPoints: 'Bật `trust proxy = true` vô điều kiện khiến Express tin cả giá trị giả mạo ở đầu chuỗi `X-Forwarded-For` do kẻ tấn công gửi từ ngoài vào. Phải đặt chính xác số lượng hop đáng tin (ví dụ `trust proxy = 3`) hoặc lọc theo dải IP CIDR của proxy nội bộ.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Nếu khách hàng báo lỗi `502 Bad Gateway` hoặc `504 Gateway Timeout` từ Nginx, bạn phân biệt hai lỗi này ngay lập tức như thế nào?',
      expectedPoints: '`502 Bad Gateway`: Nginx không kết nối được vào backend (app đã crash, chưa chạy hoặc sai cổng/socket). `504 Gateway Timeout`: Kết nối vào backend thành công nhưng backend xử lý quá chậm vượt quá `proxy_read_timeout` (thường do query DB treo hoặc deadlock).',
    },
  ],
};

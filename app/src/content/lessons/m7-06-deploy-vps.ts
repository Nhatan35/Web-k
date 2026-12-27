import type { Lesson } from '../../types';

export const m7_06_deploy_vps: Lesson = {
  slug: 'm7-06-deploy-vps',
  module: 7,
  order: 6,
  code: '7.6',
  title: 'Đưa web lên mạng thật: VPS + Tên miền + HTTPS',
  subtitle:
    'Từ localhost ra toàn thế giới: so sánh VPS vs PaaS, trỏ bản ghi DNS A/CNAME, khóa Firewall UFW (80/443), dựng Nginx Reverse Proxy, cấp HTTPS tự gia hạn bằng Certbot và chạy app bền bỉ với PM2/systemd.',
  minutes: 24,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Tự tay đưa một ứng dụng web từ `localhost` lên máy chủ VPS Ubuntu thực tế chạy 24/7 dưới tên miền riêng có ổ khóa HTTPS điểm A+, tường lửa khóa chặt và tự khởi động lại khi gặp sự cố.',
    applications: [
      {
        situation: 'Cần triển khai đồ án tốt nghiệp, trang bán hàng hoặc sản phẩm SaaS ra tên miền thật (`myshop.vn`) với chi phí chỉ 5–10 USD/tháng',
        howYouUseIt: 'Thuê VPS Linux IP tĩnh, trỏ bản ghi DNS `A`/`CNAME`, dựng Nginx Reverse Proxy + Certbot Let\'s Encrypt miễn phí và chạy app bằng `systemd`/`PM2`.',
      },
      {
        situation: 'Hóa đơn PaaS (Vercel/Render/Heroku) phình to lên hàng trăm USD/tháng khi chạy thêm WebSocket, Cronjob và PostgreSQL',
        howYouUseIt: 'Chuyển hệ thống về VPS tự quản trị kèm Docker/Nginx + Backup tự động lên S3/R2 giúp tiết kiệm 80% chi phí và hạ độ trễ về Việt Nam.',
      },
      {
        situation: 'Bảo vệ máy chủ Production mới thuê khỏi hàng nghìn bot tự động quét mật khẩu SSH và quét cổng Database trên Internet',
        howYouUseIt: 'Tắt mật khẩu SSH (chỉ dùng SSH Key), chạy app bằng user thường, bật UFW chỉ mở 22/80/443 và bind dịch vụ Docker nội bộ vào `127.0.0.1`.',
      },
    ],
    usedBy: ['Fullstack Developer', 'Backend Developer', 'DevOps / SRE', 'Indie Hacker / Tech Founder'],
  },
  outcomes: [
    'Đánh giá và chọn đúng giữa nền tảng PaaS (Vercel, Render, Fly.io) và tự quản trị VPS Linux theo từng giai đoạn phát triển dự án',
    'Cấu hình chính xác bản ghi DNS (`A`, `CNAME`) trỏ tên miền về địa chỉ IPv4 tĩnh của VPS và kiểm chứng độ phân giải bằng công cụ dòng lệnh',
    'Thiết lập hàng rào bảo mật VPS chuẩn Production: đăng nhập SSH Key, user không quyền root, tường lửa `ufw` và khắc phục bẫy Docker vượt mặt UFW',
    'Vận hành trọn vẹn chuỗi Production 24/7: `systemd`/`PM2` chạy app nội bộ `127.0.0.1:3000` → `Nginx` Reverse Proxy → `Certbot` Let\'s Encrypt HTTPS tự gia hạn',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Người dùng Internet', sublabel: 'https://myshop.vn', x: 115, y: 230 },
    { id: 'dns', kind: 'dns', label: 'DNS (Cloudflare)', sublabel: 'A: myshop.vn → 103.56.1.9', x: 315, y: 95 },
    { id: 'fw', kind: 'router', label: 'Firewall (UFW)', sublabel: 'Mở 22, 80, 443 · Khóa 3000!', x: 420, y: 230 },
    { id: 'dev', kind: 'terminal', label: 'Máy Dev (SSH Key)', sublabel: 'Quản trị qua cổng 22', x: 420, y: 365 },
    { id: 'ca', kind: 'dns', label: 'Let\'s Encrypt (ACME)', sublabel: 'Cấp SSL miễn phí 90 ngày', x: 645, y: 95 },
    { id: 'nginx', kind: 'lb', label: 'Nginx + Certbot', sublabel: 'HTTPS :443 · Nén Gzip', x: 645, y: 230 },
    { id: 'app', kind: 'server', label: 'Node App (systemd/PM2)', sublabel: '127.0.0.1:3000 · 24/7', x: 865, y: 230 },
  ],
  edges: [
    { from: 'user', to: 'dns', label: '1. Tra IP myshop.vn', dashed: true },
    { from: 'user', to: 'fw', label: '2. HTTPS :443' },
    { from: 'fw', to: 'nginx', label: 'Chỉ cho phép :80 & :443' },
    { from: 'nginx', to: 'ca', label: 'Xác minh ACME HTTP-01', dashed: true },
    { from: 'nginx', to: 'app', label: 'Proxy nội bộ 127.0.0.1:3000' },
    { from: 'dev', to: 'fw', label: 'SSH Key :22', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Web chạy ngon ở `localhost:3000`, nhưng tắt terminal là chết!',
      shortTitle: 'Chỉ ở Local',
      phase: 'problem',
      body: 'Máy tính cá nhân nằm sau NAT Wi-Fi nhà mạng, không có IP công cộng cố định và tắt máy là sập web. Ngay cả khi đã thuê VPS mà bạn chỉ gõ `node server.js` trực tiếp trên cửa sổ SSH, chỉ cần đóng cửa sổ terminal là tiến trình nhận tín hiệu `SIGHUP` và chết ngay lập tức!',
      visibleNodes: ['user', 'app', 'dev'],
      highlight: ['app'],
      packets: [
        { from: 'user', to: 'app', type: 'error', label: 'Không thể vào localhost:3000!' },
        { from: 'dev', to: 'app', type: 'lost', label: 'Đóng SSH → Tiến trình chết luôn' },
      ],
      metrics: { 'Địa chỉ Local': '127.0.0.1:3000 (chỉ mình thấy)', 'Uptime': '0% khi tắt máy/SSH' },
    },
    {
      title: 'Bước 1: Thuê VPS IP tĩnh & Trỏ bản ghi DNS `A` và `CNAME`',
      shortTitle: 'Thuê VPS & DNS',
      phase: 'setup',
      body: 'Thuê một VPS Ubuntu đặt gần người dùng (Việt Nam hoặc Singapore) có IPv4 tĩnh ví dụ `103.56.1.9`. Vào trang quản trị DNS (Cloudflare/nhà đăng ký tên miền) tạo bản ghi **`A`: `myshop.vn` → `103.56.1.9`** và **`CNAME`: `www` → `myshop.vn`**. Vài phút sau, cả thế giới gõ tên miền sẽ tìm ra đúng máy chủ của bạn!',
      visibleNodes: ['user', 'dns', 'fw'],
      highlight: ['dns'],
      packets: [
        { from: 'user', to: 'dns', type: 'dns', label: 'Hỏi bản ghi A myshop.vn?' },
        { from: 'dns', to: 'user', type: 'response', label: '103.56.1.9 (TTL 300s)' },
      ],
      metrics: { 'Bản ghi A': 'Domain gốc → IPv4 tĩnh', 'Bản ghi CNAME': 'www → myshop.vn' },
    },
    {
      title: 'Bước 2: Bảo mật từ phút thứ 0 — Dùng SSH Key & tạo user thường `deploy`',
      shortTitle: 'SSH Key & User',
      phase: 'setup',
      body: 'Chỉ 30 giây sau khi VPS mới mở mạng, bot tự động toàn cầu đã bắt đầu dò mật khẩu `root`! Việc đầu tiên phải làm là: tạo user thường (`deploy`), chép khóa công khai **SSH Key (Ed25519)** vào máy chủ, rồi tắt hoàn toàn đăng nhập mật khẩu (`PasswordAuthentication no`) và khóa đăng nhập trực tiếp `root` (`PermitRootLogin no`).',
      callouts: [
        {
          kind: 'key',
          title: 'Tại sao không bao giờ chạy web app bằng tài khoản `root`?',
          text: 'Nếu app lỡ dính 1 lỗ hổng thực thi mã (RCE), hacker sẽ chiếm ngay quyền tối cao `root` phá sạch cả máy chủ. User `deploy` giúp khoanh vùng thiệt hại!',
        },
      ],
      visibleNodes: ['dev', 'fw'],
      highlight: ['dev'],
      packets: [
        { from: 'dev', to: 'fw', type: 'syn', label: 'Đăng nhập SSH Key Ed25519 (User deploy)' },
        { from: 'fw', to: 'dev', type: 'response', label: 'Xác thực khóa thành công!' },
      ],
      metrics: { 'Xác thực SSH': 'Chỉ SSH Key (tắt mật khẩu)', 'Quyền chạy App': 'User thường (deploy)' },
    },
    {
      title: 'Bước 3: Dựng tường lửa UFW — Chỉ mở cổng 22, 80, 443 và khóa kín cổng 3000!',
      shortTitle: 'Khóa cửa UFW',
      phase: 'setup',
      body: 'Bật tường lửa **UFW** với luật mặc định chặn toàn bộ kết nối đi vào (`default deny incoming`). **LUÔN cho phép cổng 22 (`ufw allow OpenSSH`) TRƯỚC** rồi mới mở `80`, `443` và gõ `ufw enable`! Mọi cổng nội bộ như `3000` (Node), `5432` (PostgreSQL), `6379` (Redis) bị khóa kín 100% trước Internet.',
      callouts: [
        {
          kind: 'changed',
          title: 'Cẩn thận bẫy chết người của Docker với UFW!',
          text: 'Docker tự chèn luật `iptables` vượt mặt UFW! Luôn bind dịch vụ nội bộ bằng `-p 127.0.0.1:5432:5432` thay vì `-p 5432:5432`.',
        },
      ],
      visibleNodes: ['dev', 'fw', 'nginx'],
      highlight: ['fw'],
      packets: [
        { from: 'dev', to: 'fw', type: 'syn', label: 'Port 22 SSH (Allowed)' },
        { from: 'fw', to: 'nginx', type: 'request', label: 'Chỉ cho qua Port 80 & 443' },
      ],
      metrics: { 'Cổng mở': '22, 80, 443', 'Cổng 3000 / 5432 / 6379': 'Khóa kín 100%' },
    },
    {
      title: 'Bước 4: Giữ App chạy bền bỉ 24/7 bằng Linux `systemd` (hoặc PM2)',
      shortTitle: 'Chạy systemd',
      phase: 'solution',
      body: 'Đăng ký ứng dụng thành một **Linux `systemd` service** (hoặc chạy qua **PM2** kèm `pm2 startup`) chỉ lắng nghe ở giao diện nội bộ `127.0.0.1:3000`. Khi code lỡ gặp lỗi crash bất ngờ hoặc VPS khởi động lại sau bản vá hệ điều hành, `systemd` sẽ tự động dựng lại app chỉ sau 3 giây và lưu log gọn gàng vào `journalctl`!',
      callouts: [
        {
          kind: 'good',
          title: 'App chỉ lắng nghe trên `127.0.0.1:3000`',
          text: 'Ngay cả khi lỡ tắt nhầm UFW, ứng dụng gắn với `127.0.0.1` vẫn không thể bị truy cập trực tiếp từ ngoài Internet!',
        },
      ],
      visibleNodes: ['nginx', 'app'],
      highlight: ['app'],
      packets: [
        { from: 'nginx', to: 'app', type: 'request', label: 'Nội bộ: http://127.0.0.1:3000' },
        { from: 'app', to: 'nginx', type: 'response', label: '200 OK (Tự sống lại nếu crash)' },
      ],
      metrics: { 'Process Manager': 'systemd / PM2', 'Tự phục hồi': 'RestartSec=3 (chạy 24/7)' },
    },
    {
      title: 'Bước 5: Đặt Nginx làm Reverse Proxy đón khách & che giấu cổng 3000',
      shortTitle: 'Nginx Proxy',
      phase: 'solution',
      body: 'Khách hàng không bao giờ gõ `:3000` trên thanh địa chỉ! Ta cấu hình **Nginx** lắng nghe ở cổng chuẩn `80`, chuyển tiếp lưu lượng sạch về `http://127.0.0.1:3000`, gắn các header thật (`Host`, `X-Real-IP`, `X-Forwarded-Proto`), đồng thời bật nén Gzip và phục vụ trực tiếp ảnh/CSS/JS cực nhanh.',
      visibleNodes: ['user', 'fw', 'nginx', 'app'],
      highlight: ['nginx'],
      packets: [
        { from: 'user', to: 'fw', type: 'request', label: 'GET http://myshop.vn' },
        { from: 'fw', to: 'nginx', type: 'request', label: 'Cổng 80 → Nginx' },
        { from: 'nginx', to: 'app', type: 'request', label: 'proxy_pass 127.0.0.1:3000' },
      ],
      metrics: { 'Cổng công khai': '80 (chuẩn bị lên 443)', 'Tối ưu': 'Gzip + Static + Reverse Proxy' },
    },
    {
      title: 'Bước 6: Cấp chứng chỉ HTTPS miễn phí với 1 lệnh Certbot (Let\'s Encrypt)',
      shortTitle: 'Certbot HTTPS',
      phase: 'solution',
      body: 'Chạy đúng 1 lệnh `sudo certbot --nginx -d myshop.vn -d www.myshop.vn`. **Certbot** đặt một tệp mã thử thách tạm tại `/.well-known/acme-challenge/...` trên cổng 80 để **Let\'s Encrypt** gọi sang kiểm chứng bạn thật sự làm chủ tên miền (thử thách **HTTP-01**), sau đó tải chứng chỉ TLS về và tự cấu hình Nginx chuyển hướng `80 → 443`!',
      callouts: [
        {
          kind: 'myth',
          title: 'SSL miễn phí Let\'s Encrypt có kém an toàn hơn SSL trả phí không?',
          text: 'Hoàn toàn KHÔNG! Let\'s Encrypt dùng đúng chuẩn mã hóa TLS 1.3 + ECDSA/RSA 2048-bit — an toàn 100% tương đương chứng chỉ tiền triệu!',
        },
      ],
      visibleNodes: ['user', 'ca', 'nginx', 'app'],
      highlight: ['ca', 'nginx'],
      packets: [
        { from: 'nginx', to: 'ca', type: 'syn', label: 'ACME: Xin cấp SSL cho myshop.vn' },
        { from: 'ca', to: 'nginx', type: 'request', label: 'HTTP-01 check /.well-known/...' },
        { from: 'ca', to: 'nginx', type: 'response', label: 'Cấp chứng chỉ TLS 90 ngày (0 đồng!)' },
      ],
      metrics: { 'Chi phí HTTPS': '0 đồng (Let\'s Encrypt)', 'Chuẩn xác minh': 'ACME HTTP-01 / DNS-01' },
    },
    {
      title: 'Bước 7: Tự động gia hạn SSL mỗi 60 ngày & Kiểm thử bằng `--dry-run`',
      shortTitle: 'Tự gia hạn SSL',
      phase: 'solution',
      body: 'Chứng chỉ Let\'s Encrypt có vòng đời ngắn **90 ngày** để tăng tính an toàn nếu lộ khóa. Bạn không bao giờ phải gia hạn tay: Certbot tự cài sẵn lịch **`systemd timer`** kiểm tra 2 lần/ngày và tự gia hạn âm thầm khi còn dưới 30 ngày! Luôn chạy `sudo certbot renew --dry-run` ngay sau khi cài để chắc chắn lịch tự động hoạt động trơn tru.',
      callouts: [
        {
          kind: 'good',
          title: 'Nhớ giữ cổng 80 mở cho tự gia hạn & chuyển hướng',
          text: 'Cổng 80 không chạy web trần mà chỉ chuyển hướng `301` sang `https://` và phục vụ thử thách ACME HTTP-01 mỗi khi Certbot tự gia hạn!',
        },
      ],
      visibleNodes: ['user', 'fw', 'ca', 'nginx', 'app'],
      highlight: ['nginx', 'ca'],
      packets: [
        { from: 'user', to: 'fw', type: 'syn', label: 'HTTPS :443 (Ổ khóa TLS 1.3!)' },
        { from: 'fw', to: 'nginx', type: 'request', label: 'Giải mã TLS tại Nginx' },
        { from: 'nginx', to: 'app', type: 'request', label: 'HTTP nội bộ :3000' },
        { from: 'app', to: 'user', type: 'response', label: '200 OK · An toàn toàn trình!' },
      ],
      metrics: { 'Tự gia hạn': 'systemd timer (mỗi 12 giờ)', 'Kiểm thử': 'certbot renew --dry-run' },
    },
    {
      title: 'Tổng kết: Trọn vẹn chuỗi Production từ lúc gõ tên miền tới phản hồi 200 OK!',
      shortTitle: 'Lên sóng 24/7',
      phase: 'recap',
      body: 'Tất cả kiến thức xuyên suốt 7 module nay đã ghép khớp thành một cỗ máy sống thực thụ: **DNS** chỉ đường ra IP tĩnh → **UFW** khóa cổng chặn rác → **Nginx + Let\'s Encrypt** giải mã HTTPS TLS 1.3 & nén gói tin → **`systemd`/PM2** giữ ứng dụng chạy bền bỉ 24/7 dưới user thường!',
      callouts: [
        {
          kind: 'key',
          title: '2 việc PHẢI làm ngay sau khi lên sóng',
          text: '(1) Cài lịch sao lưu Database tự động ra ngoài VPS (Off-site Backup lên S3/R2) và (2) Bật giám sát Uptime + cảnh báo ổ đĩa vượt 80% + cảnh báo SSL!',
        },
      ],
      visibleNodes: ['user', 'dns', 'fw', 'ca', 'nginx', 'app', 'dev'],
      highlight: ['dns', 'fw', 'nginx', 'app'],
      packets: [
        { from: 'user', to: 'dns', type: 'dns', label: 'myshop.vn → 103.56.1.9' },
        { from: 'user', to: 'fw', type: 'request', label: 'HTTPS :443' },
        { from: 'nginx', to: 'app', type: 'response', label: 'Live Production 24/7!' },
      ],
      metrics: { 'Trạng thái': 'Production Ready', 'Bảo mật': 'SSH Key + UFW + TLS 1.3' },
    },
  ],
  theory: {
    intro:
      'Khoảnh khắc một dự án rời khỏi `localhost` và phục vụ người dùng thật trên toàn cầu dưới tên miền riêng kèm ổ khóa `https://` là cột mốc trưởng thành lớn nhất của mọi kỹ sư web. Hiểu sâu cách tự dựng VPS Linux giúp bạn làm chủ toàn bộ hạ tầng từ DNS, Firewall, Reverse Proxy đến quy trình vận hành bền vững thay vì chỉ bấm nút trên các nền tảng đóng gói sẵn.',
    beginnerAnalogy: {
      headline: 'Đưa web lên mạng thật giống như "Mở một quán cà phê ngoài mặt phố thật"!',
      story:
        '- Chạy code ở **`localhost`** giống như bạn tự pha cà phê uống trong bếp nhà mình — ngon mấy bạn bè ngoài phố cũng không thể bước vào mua.\n- **Dùng PaaS (Vercel / Render)** giống như thuê một ki-ốt trong trung tâm thương mại Vincom: điện nước, bảo vệ, biển hiệu, phòng cháy chữa cháy có ban quản lý lo trọn gói — mở bán sau 5 phút nhưng tiền thuê tăng vọt khi quán đông khách.\n- **Thuê VPS (Máy chủ ảo Linux)** giống như thuê nguyên một căn nhà mặt phố trống: rẻ hơn nhiều và toàn quyền sửa sang, nhưng bạn phải tự làm đủ 5 việc thiết yếu:\n  1. **Trỏ DNS (`A`/`CNAME`)**: Gắn tên quán lên Google Maps trỏ đúng số nhà để khách tìm tới.\n  2. **Đổi ổ khóa & khóa cửa hậu (SSH Key + UFW)**: Lắp thẻ từ cửa nhân viên (SSH Key), xây tường khóa kín cửa sổ/cửa kho (cổng 3000, DB 5432), chỉ mở đúng cửa chính (80/443).\n  3. **Thuê quản lý trực 24/7 (`systemd`/PM2)**: Nhân viên pha chế lỡ ngất là 3 giây sau tự có người vào thế ca ngay.\n  4. **Quầy lễ tân + Giấy phép chính chủ (Nginx + Certbot)**: Đón khách đẹp mắt, có chứng nhận chính chủ miễn phí tự gia hạn mỗi 60 ngày.\n  5. **Két sắt dự phòng bên ngoài (Off-site Backup)**: Cuối ngày sao lưu sổ sách mang cất ở ngân hàng phòng khi quán cháy nổ!',
      mapping: [
        { realLife: 'Đăng ký tên quán gắn vào số nhà trên Google Maps', techConcept: 'DNS Record (`A` / `CNAME`)', meaning: 'Ánh xạ tên miền dễ nhớ (`myshop.vn`) sang địa chỉ IPv4 tĩnh của VPS.' },
        { realLife: 'Thay chìa khóa thường bằng thẻ từ bảo mật cao', techConcept: 'SSH Key (Ed25519) + tắt mật khẩu', meaning: 'Ngăn chặn 100% bot dò mật khẩu đăng nhập trái phép qua cổng 22.' },
        { realLife: 'Khóa kín cửa hậu & cửa kho, chỉ mở cửa chính đón khách', techConcept: 'Firewall `ufw` (chỉ mở 22, 80, 443)', meaning: 'Chặn mọi truy cập Internet vào cổng App nội bộ (`3000`) và Database (`5432`).' },
        { realLife: 'Quản lý trực 24/7 tự động thế ca ngay khi có sự cố', techConcept: 'Linux `systemd` hoặc `PM2`', meaning: 'Giữ ứng dụng chạy nền liên tục, tự bật lại khi crash hoặc máy chủ reboot.' },
        { realLife: 'Giấy phép chính chủ miễn phí tự động gia hạn định kỳ', techConcept: 'Nginx + Certbot (Let\'s Encrypt)', meaning: 'Bật HTTPS chuẩn TLS 1.3 và tự gia hạn hoàn toàn tự động qua giao thức ACME.' },
      ],
    },
    sections: [
      {
        heading: '1. Khi nào chọn PaaS (Vercel / Render / Fly.io) vs tự quản trị VPS?',
        paragraphs: [
          'Một kỹ sư thực chiến không bao giờ cực đoan — công cụ tốt nhất phụ thuộc vào giai đoạn sản phẩm, đội ngũ và ngân sách của bạn. Nếu bạn mới có 1 ngày để dựng bản mẫu (MVP) đi gọi vốn, dùng PaaS là quyết định thông minh; nhưng khi ứng dụng có nhiều kết nối WebSocket, tác vụ chạy nền, Database lớn hoặc cần tối ưu chi phí hàng tháng, tự dựng VPS sẽ vượt trội hoàn toàn.',
        ],
        table: {
          headers: ['Tiêu chí đánh giá', 'PaaS (Vercel, Render, Railway, Fly.io)', 'VPS (DigitalOcean, Hetzner, AWS EC2, Cloud VN)'],
          rows: [
            ['Tốc độ ra mắt', 'Cực nhanh (~5 phút: nối GitHub là tự build & cấp HTTPS)', 'Cần tự cài đặt Linux, UFW, Nginx, Certbot, CI/CD (30–60 phút lần đầu)'],
            ['Chi phí khi tăng tải', 'Miễn phí/rẻ lúc nhỏ, nhưng **đắt rất nhanh** khi tăng RAM, băng thông hay số lượng service', '**Cực kỳ tối ưu chi phí** (chỉ 5–15 USD/tháng có ngay 2–8 GB RAM chạy nhiều app + DB)'],
            ['Quyền kiểm soát', 'Bị giới hạn (timeout serverless, không chỉnh kernel, khó chạy worker/WebSocket lâu)', 'Toàn quyền Linux: tùy biến Nginx, Redis, PostgreSQL, Docker, Cron, Swap tùy ý'],
            ['Trách nhiệm vận hành', 'Nhà cung cấp lo bản vá OS, SSL và chia tải cơ bản', 'Bạn tự chịu trách nhiệm bảo mật OS, backup dữ liệu, logrotate và giám sát ổ đĩa'],
            ['Phù hợp nhất cho', 'Landing page, Frontend Next.js/React, MVP cần ra mắt tức thì', 'Backend phức tạp, Realtime WebSocket, Docker Compose, tối ưu chi phí dài hạn'],
          ],
        },
      },
      {
        heading: '2. Trỏ DNS (`A`, `AAAA`, `CNAME`) & Hiểu đúng độ trễ lan truyền (TTL)',
        paragraphs: [
          'Khi bạn mua tên miền `myshop.vn` và thuê VPS có IP tĩnh `103.56.1.9`, hai thứ đó ban đầu hoàn toàn xa lạ với nhau. Ta nối chúng lại tại bảng quản trị DNS bằng 2 bản ghi cơ bản: bản ghi **`A`** ánh xạ tên miền gốc (`@` hay `myshop.vn`) sang địa chỉ IPv4 `103.56.1.9`, và bản ghi **`CNAME`** ánh xạ bí danh `www` sang `myshop.vn` (để sau này đổi IP VPS bạn chỉ phải sửa đúng 1 dòng bản ghi `A`!). Nếu VPS có IPv6, thêm bản ghi **`AAAA`** tương ứng.',
          'Một hiểu lầm phổ biến của người mới là: *"Sửa DNS phải chờ 48 tiếng mới chạy!"* Thực tế các hệ thống DNS hiện đại (như Cloudflare, Route 53) cập nhật trong vài giây; lý do máy bạn vẫn thấy trang cũ là do **DNS Cache (TTL)** còn lưu ở nhà mạng ISP hoặc hệ điều hành. Nếu trước khi chuyển máy chủ bạn chủ động hạ `TTL` xuống `60` giây, quá trình chuyển đổi sẽ hoàn tất gần như tức thì!',
        ],
      },
      {
        heading: '3. Bảo mật VPS từ phút thứ 0: SSH Key, User thường, UFW & Bẫy Docker',
        paragraphs: [
          'Bảo mật máy chủ tuân theo nguyên tắc **Đặc quyền tối thiểu (Principle of Least Privilege)** và **Thu hẹp bề mặt tấn công (Minimal Attack Surface)**.',
          'Ngay lần đăng nhập đầu tiên, bạn cần thực hiện đủ 4 bước: (1) Tạo user `deploy`, cấp `sudo`, chép khóa công khai SSH Ed25519; (2) Chỉnh `/etc/ssh/sshd_config` đặt `PasswordAuthentication no` và `PermitRootLogin no` (nhớ mở thêm 1 cửa sổ SSH thứ hai để thử đăng nhập thành công rồi mới đóng cửa sổ cũ!); (3) Bật tường lửa `ufw` chỉ mở đúng cổng `22`, `80`, `443`; (4) Bật `unattended-upgrades` tự cập nhật bản vá bảo mật Ubuntu.',
          'Đặc biệt lưu ý một cạm bẫy mà ngay cả nhiều kỹ sư lâu năm cũng từng mắc: **Docker tự động chèn quy tắc vào chuỗi `DOCKER` trong `iptables` đứng TRƯỚC chuỗi của `UFW`**. Nếu bạn chạy `docker run -p 5432:5432 postgres`, cổng PostgreSQL sẽ mở toang ra toàn thế giới bất chấp UFW đã chặn! Luôn ghi rõ địa chỉ loopback **`-p 127.0.0.1:5432:5432`** cho mọi dịch vụ nội bộ (Database, Redis, Backend API).',
        ],
      },
      {
        heading: '4. Trọn bộ cấu hình Production: UFW + `systemd` + Nginx Reverse Proxy + Certbot',
        paragraphs: [
          'Dưới đây là trọn bộ quy trình lệnh và hai file cấu hình mẫu chuẩn Production cho Ubuntu 24.04 LTS — bạn có thể tái sử dụng trực tiếp cho mọi dự án thật:',
        ],
        code: {
          language: 'bash',
          caption: 'Quy trình dựng VPS Production + Nginx Reverse Proxy + systemd + Certbot HTTPS',
          content: `# === 1) Cài gói cần thiết & Khóa Firewall UFW ===
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx ufw certbot python3-certbot-nginx

sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH         # BẮT BUỘC mở SSH trước khi enable!
sudo ufw allow 'Nginx Full'    # Mở cổng 80 (ACME/Redirect) và 443 (HTTPS)
sudo ufw enable

# === 2) File /etc/nginx/sites-available/myshop.vn ===
# server {
#     listen 80;
#     server_name myshop.vn www.myshop.vn;
#
#     location / {
#         proxy_pass http://127.0.0.1:3000;
#         proxy_http_version 1.1;
#         proxy_set_header Host $host;
#         proxy_set_header X-Real-IP $remote_addr;
#         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#         proxy_set_header X-Forwarded-Proto $scheme;
#     }
# }

# === 3) Kích hoạt site Nginx & Cấp HTTPS tự gia hạn ===
sudo ln -s /etc/nginx/sites-available/myshop.vn /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d myshop.vn -d www.myshop.vn
sudo certbot renew --dry-run   # Kiểm chứng kịch bản tự gia hạn!`,
        },
      },
      {
        heading: '5. Vận hành bền vững sau ngày lên sóng: Log Rotation, Off-site Backup & Giám sát',
        paragraphs: [
          'Đưa web lên chạy được chỉ mới là 50% chặng đường — 50% còn lại là giữ web **không bao giờ sập ngầm hay mất dữ liệu** sau 6 tháng vận hành.',
          'Có 3 kẻ thù thầm lặng trên VPS: **đầy 100% ổ đĩa** (do file log hoặc ảnh Docker cũ tích tụ không dọn — khi ổ cứng đầy 100%, PostgreSQL lập tức dừng ghi và bạn thậm chí không đăng nhập được SSH!), **mất dữ liệu vì hỏng ổ cứng / xóa nhầm** (luôn phải có cron `pg_dump` mã hóa đẩy ra ngoài máy chủ lên AWS S3 hoặc Cloudflare R2, và định kỳ khôi phục thử!), và **chết dịch vụ lúc nửa đêm mà không ai hay** (dùng UptimeRobot/BetterStack miễn phí kiểm tra mỗi phút và cảnh báo hết hạn SSL trước 14 ngày).',
        ],
        bullets: [
          '**Xoay vòng Log (`logrotate` / `journald`)**: Giới hạn dung lượng tối đa log Nginx và `systemd` (`SystemMaxUse=500M` trong `/etc/systemd/journald.conf`) để không bao giờ đầy ổ đĩa.',
          '**Nguyên tắc sao lưu 3-2-1**: Giữ ít nhất 3 bản sao, trên 2 loại lưu trữ khác nhau, trong đó ít nhất 1 bản nằm **ngoài VPS hiện tại (Off-site)**.',
          '**Zero-Downtime Reload**: Khi cập nhật code mới, xây bản build mới xong rồi `pm2 reload` hoặc chuyển upstream Nginx mượt mà để khách đang truy cập không bị ngắt kết nối đột ngột.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Tự khóa nhốt chính mình ngoài VPS khi bật Firewall UFW!',
        scenario: 'Chạy lệnh `sudo ufw default deny incoming` rồi bấm `sudo ufw enable` mà QUÊN chạy `sudo ufw allow OpenSSH` (cổng 22) trước đó.',
        impact: 'Ngay khi phiên SSH hiện tại bị ngắt, bạn mất hoàn toàn quyền đăng nhập SSH vào máy chủ của chính mình!',
        mitigation: 'Luôn chạy `sudo ufw allow 22/tcp` (hoặc cổng SSH tùy chỉnh) trước `ufw enable` và kiểm tra bằng `sudo ufw status`. Nếu lỡ bị nhốt, phải vào Web Console (VNC) trên trang quản trị Cloud để mở lại.',
      },
      {
        title: 'Docker âm thầm vượt qua (bypass) tường lửa UFW!',
        scenario: 'Bạn đã bật UFW chặn cổng `5432` của PostgreSQL và `6379` của Redis, nhưng lại chạy `docker run -p 5432:5432 postgres`.',
        impact: 'Docker tự chèn quy tắc vào chuỗi `DOCKER` của `iptables` đứng TRƯỚC chuỗi `UFW`, khiến cổng Database vẫn mở toang ra toàn Internet và bị hacker quét mã hóa tống tiền chỉ sau 24 giờ!',
        mitigation: 'Khi chạy Docker trên VPS, luôn gắn tường minh loopback `-p 127.0.0.1:5432:5432` cho mọi dịch vụ nội bộ (DB, Redis, App) thay vì `-p 5432:5432`.',
      },
      {
        title: 'Ổ đĩa VPS đầy 100% do file Log phình to không xoay vòng',
        scenario: 'Ứng dụng ghi log trực tiếp bằng `nohup node app.js > out.log &` mà không cấu hình giới hạn dung lượng hay xoay vòng log.',
        impact: 'Sau 3 tháng file `out.log` phình lên 40 GB lấp kín 100% ổ cứng → PostgreSQL ngừng hoạt động, Nginx báo lỗi 500 và hệ thống không tạo được file tạm để đăng nhập!',
        mitigation: 'Dùng `systemd` (`journald` đặt `SystemMaxUse=500M`) hoặc `PM2` kèm module `pm2-logrotate`, dọn rác Docker định kỳ (`docker system prune`) và đặt cảnh báo dung lượng ổ đĩa ở ngưỡng 80%.',
      },
      {
        title: 'Đóng cổng 80 làm hỏng cơ chế tự gia hạn Certbot HTTP-01 sau 90 ngày',
        scenario: 'Sau khi cấp xong HTTPS ở cổng 443, quản trị viên nghĩ cổng 80 không cần nữa nên khóa luôn cổng 80 trên UFW.',
        impact: '60 ngày sau, Certbot tự chạy gia hạn qua thử thách HTTP-01 bị Let\'s Encrypt báo lỗi Timeout; tới ngày thứ 90 chứng chỉ hết hạn và toàn bộ khách thấy màn hình cảnh báo đỏ!',
        mitigation: 'Luôn giữ cổng 80 mở trên UFW và để Nginx chuyển hướng `301` sang HTTPS (trừ đường dẫn `/.well-known/acme-challenge/`), hoặc chuyển sang xác thực **DNS-01** qua API Cloudflare.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách giữ ứng dụng chạy liên tục và xử lý file Log trên VPS',
        junior: 'Chạy app bằng `nohup node app.js > out.log &` bằng quyền `root` → app chết không tự bật lại và vài tháng sau file log đầy cứng ổ đĩa đánh sập cả Database!',
        senior: 'Chạy app dưới user thường `deploy` bằng `systemd` (hoặc `pm2` + `pm2-logrotate`), bind chặt vào `127.0.0.1:3000`, giới hạn dung lượng log và đặt cảnh báo disk > 80%.',
      },
      {
        topic: 'Quản lý chứng chỉ SSL/TLS trên máy chủ tự vận hành',
        junior: 'Tạo chứng chỉ thủ công rồi đặt lịch nhắc điện thoại 90 ngày sau vào SSH gia hạn tay — đúng dịp nghỉ lễ quên mất khiến website hiện cảnh báo đỏ!',
        senior: 'Dùng **Certbot** (hoặc **Caddy** tự động 100% HTTPS), xác minh `certbot renew --dry-run` và `systemd timer`, kèm công cụ giám sát tự báo động nếu SSL còn dưới 14 ngày.',
      },
      {
        topic: 'Sao lưu cơ sở dữ liệu (Database Backup)',
        junior: 'Lưu file backup `dump.sql` nằm ngay trong thư mục `/root/backup` trên chính con VPS đó — đến khi VPS cháy ổ cứng hoặc bị ransomware thì mất sạch cả bản chính lẫn bản sao!',
        senior: 'Thiết lập cron tự động `pg_dump` nén + mã hóa đẩy ra kho lưu trữ ngoài (**Off-site S3 / Cloudflare R2**) mỗi ngày và định kỳ diễn tập khôi phục trên máy test.',
      },
      {
        topic: 'Kết nối giữa Nginx và Backend App trên cùng VPS',
        junior: 'Cho Node.js lắng nghe `0.0.0.0:3000`, quên truyền `X-Real-IP` và `X-Forwarded-Proto` khiến app luôn tưởng mọi khách đều có IP `127.0.0.1` và chạy HTTP!',
        senior: 'Bind Node.js vào `127.0.0.1:3000`, cấu hình đủ `proxy_set_header` (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`) và bật `trust proxy` đúng số lớp proxy trong Express/NestJS.',
      },
    ],
    myths: [
      {
        myth: 'Chứng chỉ SSL miễn phí của Let\'s Encrypt kém an toàn hơn chứng chỉ trả phí hàng triệu đồng/năm.',
        truth:
          'Về mặt **mã hóa đường truyền TLS**, chứng chỉ Let\'s Encrypt dùng đúng chuẩn thuật toán hiện đại (ECDSA / RSA 2048-bit + TLS 1.3) nên an toàn **100% tương đương** chứng chỉ trả phí! Chứng chỉ trả phí chủ yếu khác ở dịch vụ xác minh pháp nhân doanh nghiệp (OV/EV) hoặc bảo hiểm thương mại đi kèm.',
      },
      {
        myth: 'Đã bật tường lửa UFW chỉ mở 22, 80, 443 thì mọi container Docker chạy trên VPS đều an toàn tuyệt đối.',
        truth:
          'Sai lầm cực kỳ phổ biến! Docker tự động sửa `iptables` chen trước chuỗi UFW. Nếu dùng `-p 5432:5432` thay vì `-p 127.0.0.1:5432:5432`, cổng 5432 vẫn bị lộ trực tiếp ra toàn Internet!',
      },
      {
        myth: 'Thuê VPS giá rẻ 5 USD thì không thể gánh nổi website có vài nghìn người truy cập cùng lúc.',
        truth:
          'Một VPS 2 vCPU / 2 GB RAM cấu hình gọn với Nginx + Gzip/Brotli + Redis Cache + CDN Cloudflare phía trước có thể dễ dàng phục vụ hàng nghìn yêu cầu mỗi giây với độ trễ siêu thấp — quan trọng là tối ưu kiến trúc chứ không phải ném tiền mua máy to.',
      },
      {
        myth: 'Nếu chỉ làm Backend API thì không cần cài HTTPS vì không có người dùng mở trình duyệt trực tiếp.',
        truth:
          'Mọi trình duyệt hiện đại (Mixed Content Policy) và cả iOS App Transport Security / Android Network Security đều **chặn** ứng dụng HTTPS gọi sang API HTTP không mã hóa; chưa kể HTTP trần làm lộ toàn bộ JWT Token và mật khẩu qua Wi-Fi công cộng!',
      },
    ],
    references: [
      { label: 'Let\'s Encrypt — How It Works (ACME Protocol)', url: 'https://letsencrypt.org/how-it-works/' },
      { label: 'EFF Certbot — Official Instructions for Nginx on Ubuntu', url: 'https://certbot.eff.org/' },
      { label: 'Ubuntu Documentation — UFW (Uncomplicated Firewall)', url: 'https://help.ubuntu.com/community/UFW' },
      { label: 'Docker Docs — Packet Filtering and Firewalls (UFW Warning)', url: 'https://docs.docker.com/engine/network/packet-filtering-firewalls/' },
    ],
  },
  realWorld: [
    {
      app: 'Các Startup SaaS & Công nghệ tại Việt Nam',
      tag: 'Tối ưu 85% chi phí hạ tầng',
      title: 'Di chuyển từ PaaS tốn 400 USD/tháng về cặp VPS Linux + Nginx chỉ còn 40 USD/tháng',
      story:
        'Rất nhiều startup giai đoạn đầu chạy trên PaaS rất tiện, nhưng khi sản phẩm đạt 20.000 người dùng hoạt động kèm WebSocket realtime, background worker và PostgreSQL vài chục GB, hóa đơn băng thông và phụ phí tính theo giờ chạy nhảy vọt lên 400–600 USD/tháng. Chuyển về cặp VPS đặt tại Việt Nam/Singapore chạy Ubuntu + Nginx + Certbot + `systemd`/Docker kèm backup tự động lên Cloudflare R2 giúp giảm tới 85% chi phí cố định mà độ trễ (RTT) cho khách hàng tại Việt Nam còn giảm từ 180 ms xuống còn 20 ms!',
      takeaway: 'Làm chủ kỹ năng dựng và bảo mật VPS mang lại quyền tự chủ tuyệt đối về cả hiệu năng lẫn chi phí.',
    },
    {
      app: 'Let\'s Encrypt & Bước ngoặt 95% lưu lượng Web toàn cầu dùng HTTPS',
      tag: 'Tự động hóa ACME Protocol',
      title: 'Từ chỗ phải mua SSL đắt đỏ & hay quên gia hạn đến 100% tự động miễn phí',
      story:
        'Trước năm 2015, ngay cả các trang thương mại điện tử và cổng thông tin lớn tại Việt Nam vẫn thường xuyên gặp sự cố "chứng chỉ SSL hết hạn vào ngày nghỉ Tết" do quản trị viên phải mua và gia hạn thủ công từng năm. Sự ra đời của **Let\'s Encrypt** và giao thức tự động **ACME** (Certbot, Caddy) đã xóa bỏ rào cản chi phí lẫn lỗi quên tay của con người, đưa tỉ lệ tải trang qua HTTPS trên trình duyệt toàn cầu vượt mốc 95%.',
      takeaway: 'Tự động hóa hoàn toàn vòng đời chứng chỉ SSL (ACME + `dry-run` + cảnh báo hết hạn) là chuẩn bắt buộc của vận hành hiện đại.',
    },
    {
      app: 'Cảnh báo thực tế: Sự cố lộ cổng Database Docker trên VPS mới',
      tag: 'An ninh hạ tầng Production',
      title: 'Hàng chục nghìn máy chủ PostgreSQL/Redis bị quét và đòi tiền chuộc vì thiếu `127.0.0.1:`',
      story:
        'Các báo cáo an ninh mạng hằng năm ghi nhận hàng chục nghìn máy chủ mới triển khai trên VPS bị bot Shodan/Censys phát hiện chỉ trong vòng chưa đầy 1 giờ sau khi khởi động. Thủ phạm phổ biến nhất không phải lỗ hổng zero-day cao siêu, mà là lập trình viên đã bật UFW nhưng lại chạy `docker compose` với `ports: - "5432:5432"` làm Docker xuyên thẳng qua tường lửa UFW mở cổng Database ra toàn Internet!',
      takeaway: 'Luôn kiểm tra cổng đang mở từ bên ngoài và gắn tường minh `127.0.0.1:` cho mọi container nội bộ.',
    },
  ],
  lab: {
    summary:
      'Thực hành ngay trên Windows PowerShell với 5 bước kiểm tra hạ tầng thực tế: tra cứu bản ghi DNS `A` và `CNAME`, kiểm tra chứng chỉ Let\'s Encrypt và ngày hết hạn HTTPS bằng `curl.exe`, kiểm chứng chuyển hướng tự động `80 → 443` và tạo cặp khóa SSH Ed25519 chuẩn bảo mật để sẵn sàng đăng nhập VPS.',
    tools: ['Windows PowerShell', 'nslookup', 'curl.exe', 'OpenSSH (ssh-keygen)'],
    steps: [
      {
        title: 'Bước 1: Tra cứu bản ghi DNS A (tên miền → IPv4) của một trang web thực tế',
        instruction:
          'Chạy `nslookup -type=A` để xem tên miền `github.com` đang trỏ về địa chỉ IPv4 công cộng nào.',
        command: 'nslookup -type=A github.com',
        expectedOutput: 'Non-authoritative answer:\nName:    github.com\nAddress:  20.205.243.166',
      },
      {
        title: 'Bước 2: Kiểm tra bản ghi CNAME của subdomain `www`',
        instruction:
          'Thử tra cứu bản ghi `CNAME` của `www.github.com` để thấy bí danh `www` trỏ về tên miền gốc `github.com` thay vì lặp lại IP.',
        command: 'nslookup -type=CNAME www.github.com',
        expectedOutput: 'Non-authoritative answer:\nwww.github.com  canonical name = github.com',
      },
      {
        title: 'Bước 3: Kiểm tra chuyển hướng HTTP (cổng 80) sang HTTPS (cổng 443)',
        instruction:
          'Dùng `curl.exe -I` gọi vào địa chỉ `http://letsencrypt.org` (cổng 80) để quan sát máy chủ trả mã `301 Moved Permanently` ép chuyển sang `https://`.',
        command: 'curl.exe -I http://letsencrypt.org',
        expectedOutput: 'HTTP/1.1 301 Moved Permanently\nLocation: https://letsencrypt.org/\nServer: nginx',
        tip: 'Trên Windows PowerShell luôn dùng `curl.exe` thay vì `curl` để tránh gọi nhầm lệnh `Invoke-WebRequest`.',
      },
      {
        title: 'Bước 4: Soi chi tiết chứng chỉ TLS/SSL (Đơn vị cấp & Ngày hết hạn)',
        instruction:
          'Dùng `curl.exe -vI` kết hợp `findstr` trên Windows để lọc đúng thông tin `subject`, `issuer` (Let\'s Encrypt) và `expire date` của chứng chỉ HTTPS.',
        command: 'curl.exe -vI https://letsencrypt.org 2>&1 | findstr /I "subject issuer expire"',
        expectedOutput: '*  subject: CN=letsencrypt.org\n*  expire date: Jun 18 12:00:00 2026 GMT\n*  issuer: C=US; O=Let\'s Encrypt; CN=E6',
      },
      {
        title: 'Bước 5: Xem cú pháp tạo cặp khóa SSH Ed25519 bảo mật trên Windows',
        instruction:
          'Kiểm tra phiên bản OpenSSH tích hợp sẵn trên Windows 10/11 (sẵn sàng chạy `ssh-keygen -t ed25519` để tạo cặp khóa đăng nhập VPS không cần mật khẩu).',
        command: 'ssh -V',
        expectedOutput: 'OpenSSH_for_Windows_9.5p1, LibreSSL 3.8.2',
        tip: 'Khi có VPS thật, chạy `ssh-keygen -t ed25519 -C "deploy@myshop.vn"` rồi chép nội dung file `.pub` (KHÔNG BAO GIỜ chia sẻ file private key!) vào `~/.ssh/authorized_keys` trên VPS.',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng Certbot xác thực theo chuẩn HTTP-01, cổng `80` vẫn bắt buộc mở trên Firewall UFW dù website của bạn chuyển hướng 100% khách sang HTTPS ở cổng `443`?',
      'Sự khác biệt thực tế giữa việc quản lý ứng dụng bằng Linux `systemd` trực tiếp so với dùng `PM2` là gì?',
      'Nếu bạn chạy Docker trên VPS đã bật UFW, làm sao bạn kiểm tra chắc chắn cổng `5432` của PostgreSQL không bị lộ ra ngoài Internet?',
      'Vì sao bản sao lưu (backup) Database lưu ngay trên cùng ổ đĩa VPS lại gần như vô nghĩa trong nhiều kịch bản sự cố thật?',
    ],
  },
  quiz: [
    {
      id: 'm7-06-q1',
      kind: 'single',
      prompt: 'Để trỏ tên miền gốc (`myshop.vn`) về địa chỉ IPv4 tĩnh `103.56.1.9` của VPS, bạn phải tạo loại bản ghi DNS nào?',
      options: ['Bản ghi CNAME', 'Bản ghi AAAA', 'Bản ghi A', 'Bản ghi PTR'],
      correctIndex: 2,
      explanation:
        'Bản ghi `A` (Address) ánh xạ tên miền sang địa chỉ IPv4. (`AAAA` dùng cho IPv6, `CNAME` cho bí danh trỏ sang tên miền khác, `MX` cho máy chủ gửi nhận email).',
    },
    {
      id: 'm7-06-q2',
      kind: 'single',
      prompt: 'Trên một VPS chạy Nginx Reverse Proxy đứng trước ứng dụng Node.js ở cổng `3000` và PostgreSQL ở cổng `5432`, bộ cổng đi vào (incoming) nào nên được mở trên Firewall UFW?',
      options: [
        'Mở `22`, `80`, `443` và mở thêm `3000` để Nginx Reverse Proxy chuyển tiếp được yêu cầu vào Node.js',
        'Chỉ mở duy nhất cổng `443` và đóng cả cổng `80` để ép toàn bộ trình duyệt truy cập bằng HTTPS',
        'Mở `22`, `443` và `5432` để công cụ quản trị kết nối Database, còn cổng `3000` khóa nội bộ',
        'Chỉ mở `22` (SSH), `80` (HTTP) và `443` (HTTPS); đóng chặt `3000` và `5432`',
      ],
      correctIndex: 3,
      explanation:
        'Áp dụng nguyên tắc bề mặt tấn công tối thiểu: chỉ mở các cổng thiết yếu ra Internet (`22`, `80`, `443`); Node.js và Database chỉ lắng nghe nội bộ trên `127.0.0.1`.',
    },
    {
      id: 'm7-06-q3',
      kind: 'incident',
      context:
        'Một lập trình viên triển khai PostgreSQL trên VPS Ubuntu bằng lệnh `docker run -d -p 5432:5432 postgres` dù trước đó đã cấu hình `ufw default deny incoming` và chỉ cho phép 22, 80, 443. Hai ngày sau, toàn bộ dữ liệu Database bị hacker từ nước ngoài quét thấy và mã hóa tống tiền!',
      prompt: 'Vì sao UFW không chặn được kết nối tới cổng 5432 của container Docker?',
      options: [
        'Docker sửa `iptables` chen trước luật UFW; cần bind rõ `-p 127.0.0.1:5432:5432`',
        'UFW chỉ lọc lưu lượng TCP của tiến trình chạy trực tiếp trên host và bỏ qua mọi giao diện mạng ảo',
        'Cổng `5432` nằm trong danh sách dịch vụ hệ thống mặc định được Ubuntu tự động mở khi cài PostgreSQL',
        'Chưa khởi động lại dịch vụ `ufw` sau khi tạo container nên tường lửa chưa áp dụng luật mới',
      ],
      correctIndex: 0,
      explanation:
        'Cú pháp `-p 5432:5432` của Docker mặc định bind vào `0.0.0.0` và chèn luật DNAT vượt mặt UFW. Bắt buộc thêm `127.0.0.1:` cho mọi dịch vụ chỉ dùng nội bộ!',
    },
    {
      id: 'm7-06-q4',
      kind: 'single',
      prompt: 'Vì sao KHÔNG được chạy ứng dụng Node.js production đơn thuần bằng lệnh `node server.js` trực tiếp trong cửa sổ SSH?',
      options: [
        'Chạy trực tiếp trong SSH khiến Node.js không thể đọc được tệp biến môi trường `.env` trong thư mục dự án',
        'Tiến trình khởi chạy từ phiên SSH bị giới hạn ở 128 kết nối TCP đồng thời nên Nginx sẽ trả lỗi `502`',
        'Đóng SSH (`SIGHUP`), app crash hay VPS reboot sẽ làm app tắt hẳn → cần `systemd` hoặc `PM2`',
        'Lệnh `node server.js` chạy ở chế độ đồng bộ đơn luồng, chỉ khi bọc qua `PM2` mới mở được nhiều kết nối',
      ],
      correctIndex: 2,
      explanation:
        '`systemd` hoặc `PM2` (kèm `pm2 startup`) giữ tiến trình chạy daemon nền, ghi log tập trung và tự khởi động lại tức thì khi app crash hoặc VPS reboot.',
    },
    {
      id: 'm7-06-q5',
      kind: 'single',
      prompt: 'Chứng chỉ SSL miễn phí của Let\'s Encrypt chỉ có thời hạn 90 ngày nhằm mục đích gì và làm sao không bao giờ quên gia hạn?',
      options: [
        'Hạn chế tải xác thực cho máy chủ ACME nên người dùng cần chạy lệnh `certbot` thủ công gia hạn mỗi cuối quý',
        'Giảm rủi ro khi lộ private key và thúc đẩy tự động gia hạn bằng `certbot renew` qua `systemd timer`',
        'Chuẩn TLS 1.3 quy định mọi chứng chỉ miễn phí có thời hạn tối đa 90 ngày, chỉ chứng chỉ trả phí mới được 1 năm',
        'Để tránh làm đầy bộ nhớ đệm OCSP trên Nginx nên hệ thống buộc phải xóa và cấp mới chứng chỉ sau 3 tháng',
      ],
      correctIndex: 1,
      explanation:
        'Let\'s Encrypt thiết kế vòng đời ngắn 90 ngày kết hợp giao thức ACME tự động gia hạn (khi còn dưới 30 ngày) giúp vừa an toàn cao vừa triệt tiêu rủi ro quên gia hạn bằng tay.',
    },
    {
      id: 'm7-06-q6',
      kind: 'incident',
      context:
        'Website chạy ngon suốt 4 tháng trên VPS Ubuntu 25 GB SSD với lệnh tạm `nohup node dist/server.js > app.log &`. Sáng thứ Hai, toàn bộ website báo lỗi 500, PostgreSQL không ghi được đơn hàng mới và khi SSH vào gõ lệnh tạo file tạm thì Linux báo `No space left on device`!',
      prompt: 'Nguyên nhân trực tiếp nhất và giải pháp bền vững lâu dài là gì?',
      options: [
        'Tiến trình chạy bằng `nohup` gây rò rỉ bộ nhớ RAM rồi tự xả toàn bộ sang phân vùng Swap làm cạn sạch dung lượng ổ SSD',
        'PostgreSQL tự động sinh bản sao lưu đầy đủ mỗi ngày trong `/var/lib/postgresql` mà không xóa các bản ghi WAL cũ',
        'Nginx lưu đệm toàn bộ phản hồi API của 4 tháng vào `/var/cache/nginx` vì chưa bật giới hạn `client_max_body_size`',
        'File `app.log` phình đầy 100% ổ đĩa → chuyển sang `systemd`/`PM2` có xoay vòng log và cảnh báo mốc 80%',
      ],
      correctIndex: 3,
      explanation:
        'File log không giới hạn dung lượng là sát thủ thầm lặng số 1 trên VPS. Chuyển sang quản lý bằng `systemd`/`pm2-logrotate` và đặt cảnh báo dung lượng ổ đĩa sớm sẽ ngăn triệt để sự cố này.',
    },
  ],
  interview: [
    {
      question:
        'Nếu bạn vừa trỏ bản ghi DNS `A` sang IP VPS mới nhưng mở trình duyệt vẫn thấy trang web ở máy chủ cũ, những nguyên nhân nào có thể gây ra và bạn kiểm tra chính xác bằng cách nào?',
      answer:
        'Nguyên nhân phổ biến nhất là **DNS Caching (TTL)** ở nhiều tầng: cache trình duyệt (`chrome://net-internals/#dns`), cache hệ điều hành, cache router Wi-Fi và cache Recursive Resolver của nhà mạng ISP. Để kiểm tra giá trị bản ghi thật mà không bị đánh lừa bởi cache máy cục bộ, hãy hỏi thẳng DNS công cộng hoặc máy chủ DNS gốc (Authoritative Nameserver) bằng `nslookup myshop.vn 1.1.1.1` hoặc `dig @1.1.1.1 myshop.vn A`. Trước các đợt chuyển máy chủ dự kiến, nên hạ TTL xuống 60 giây trước đó 24 giờ.',
    },
    {
      question:
        'Làm sao cấp chứng chỉ HTTPS wildcard (`*.myshop.vn`) với Let\'s Encrypt khi thử thách HTTP-01 không hỗ trợ?',
      answer:
        'Chứng chỉ Wildcard (`*.myshop.vn` phủ mọi subdomain như `api.`, `admin.`, `shop1.`) bắt buộc sử dụng thử thách **DNS-01**: Certbot (kèm plugin như `python3-certbot-dns-cloudflare`) sẽ tự động gọi API của nhà cung cấp DNS bằng API Token hạn chế quyền để tạo bản ghi `TXT` tạm tên `_acme-challenge.myshop.vn`, chờ Let\'s Encrypt xác minh quyền kiểm soát toàn vùng DNS rồi tự xóa bản ghi tạm đó sau khi nhận chứng chỉ.',
    },
    {
      question:
        'Khi đặt Nginx Reverse Proxy đứng trước ứng dụng Express/Node.js trên VPS, vì sao hệ thống Rate Limit theo IP trên ứng dụng đột ngột chặn nhầm TẤT CẢ người dùng cùng lúc?',
      answer:
        'Vì mọi kết nối đi tới ứng dụng Node.js đều xuất phát từ chính Nginx trên cùng máy (`127.0.0.1`), nên nếu không cấu hình đúng, ứng dụng sẽ thấy `req.ip` của 100% khách hàng đều là `127.0.0.1` và tính chung vào đúng 1 hạn mức Rate Limit! Cách sửa chuẩn: trên Nginx phải cấu hình `proxy_set_header X-Real-IP $remote_addr;` và `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`, đồng thời trên Express bật đúng số lớp proxy `app.set(\'trust proxy\', 1)` (không đặt `true` bừa bãi để tránh hacker giả mạo `X-Forwarded-For`).',
    },
  ],
  deliverable: {
    title: 'Viết file Linux `systemd` Unit + Cấu hình Nginx Reverse Proxy chuẩn Production trên VPS',
    brief: `Bạn cần đưa ứng dụng Node.js đã biên dịch tại \`/srv/myshop/dist/server.js\` (lắng nghe nội bộ ở \`127.0.0.1:3000\`) lên VPS Ubuntu phục vụ tên miền \`myshop.vn\`.

Hãy hoàn thiện trọn bộ tài liệu triển khai gồm 4 phần:
1) File \`/etc/systemd/system/myshop.service\` chạy dưới user thường \`deploy\` (tuyệt đối không chạy \`root\`), đọc biến môi trường từ \`/srv/myshop/.env\`, tự khởi động lại sau 3 giây khi crash (\`Restart=always\`) và tự chạy khi VPS reboot (\`multi-user.target\`)
2) Block cấu hình Nginx Reverse Proxy truyền đầy đủ header IP thật (\`Host\`, \`X-Real-IP\`, \`X-Forwarded-For\`, \`X-Forwarded-Proto\`) sang \`127.0.0.1:3000\`
3) Bộ lệnh kích hoạt service, xem log realtime bằng \`journalctl\`, mở UFW đúng cổng và cấp HTTPS tự gia hạn bằng Certbot
4) Phương án sao lưu Database định kỳ ra ngoài VPS (Off-site Backup).`,
    rubric: [
      '30% Viết đúng cấu trúc file `systemd` đủ 3 phần `[Unit]`, `[Service]`, `[Install]` với `User=deploy`, `EnvironmentFile`, `Restart=always`, `RestartSec=3`',
      '25% Cấu hình Nginx Reverse Proxy trỏ `http://127.0.0.1:3000` kèm đủ 4 header chuyển tiếp quan trọng',
      '25% Ghi chính xác chuỗi lệnh `systemctl daemon-reload`, `enable --now`, `journalctl -u myshop -f`, UFW (22/80/443) và `certbot --nginx` + `--dry-run`',
      '20% Đề xuất lịch backup DB tự động mã hóa đẩy ra Off-site (S3 / Cloudflare R2) kèm kiểm thử khôi phục',
    ],
    sampleSolution: `**1) File \`/etc/systemd/system/myshop.service\`:**
\`\`\`ini
[Unit]
Description=MyShop Node.js Production API
After=network.target

[Service]
Type=simple
User=deploy
Group=deploy
WorkingDirectory=/srv/myshop
EnvironmentFile=/srv/myshop/.env
ExecStart=/usr/bin/node /srv/myshop/dist/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
\`\`\`

**2) Cấu hình Nginx (\`/etc/nginx/sites-available/myshop.vn\`):**
\`\`\`nginx
server {
    listen 80;
    server_name myshop.vn www.myshop.vn;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
\`\`\`

**3) Lệnh kích hoạt, xem log, khóa UFW & bật HTTPS:**
- Kích hoạt app: \`sudo systemctl daemon-reload\`, tiếp theo \`sudo systemctl enable --now myshop\`
- Theo dõi log realtime: \`sudo journalctl -u myshop -f\`
- Khóa Firewall (luôn mở SSH trước!): \`sudo ufw allow OpenSSH\`, \`sudo ufw allow 'Nginx Full'\`, \`sudo ufw default deny incoming\`, \`sudo ufw enable\`
- Cấp HTTPS & thử gia hạn: \`sudo nginx -t\`, \`sudo systemctl reload nginx\`, \`sudo certbot --nginx -d myshop.vn -d www.myshop.vn\`, \`sudo certbot renew --dry-run\`

**4) Sao lưu Off-site Database:**
- Tạo cron job lúc 03:00 sáng chạy \`pg_dump\` nén gzip, mã hóa rồi đẩy lên bucket S3 / Cloudflare R2 riêng biệt (chính sách giữ 30 ngày) và định kỳ mỗi tháng khôi phục thử vào máy staging để đảm bảo file backup dùng được thật.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Giữa việc tự dựng VPS Ubuntu từ đầu và triển khai lên nền tảng PaaS (như Render/Fly.io/Vercel), tiêu chí thực tế nào giúp bạn quyết định chọn phương án nào cho một dự án mới của công ty?',
      expectedPoints:
        'Cân bằng giữa **tốc độ ra thị trường (Time-to-Market)**, **năng lực vận hành của đội ngũ** và **chi phí dài hạn**. Giai đoạn MVP cần ra mắt nhanh hoặc đội chỉ có Frontend/Product Dev thì chọn PaaS để tập trung vào tính năng kinh doanh. Khi hệ thống ổn định, cần chạy WebSocket/Worker/DB lớn, cần kiểm soát độ trễ khu vực Việt Nam hoặc hóa đơn PaaS vượt ngưỡng thì chuyển sang VPS/Cloud tự quản trị kèm tự động hóa CI/CD và backup.',
    },
    {
      role: 'Security Lead',
      question:
        'Tại sao việc cấp quyền `root` chạy tiến trình ứng dụng web Node.js/Python lại cực kỳ nguy hiểm ngay cả khi bạn đã bật tường lửa UFW và HTTPS?',
      expectedPoints:
        'Tường lửa UFW và HTTPS chỉ bảo vệ tầng mạng và đường truyền; chúng không chặn được lỗ hổng bên trong code ứng dụng (như thực thi mã từ xa RCE, Command Injection hoặc Path Traversal) đi qua cổng 443 hoàn toàn hợp lệ. Nếu ứng dụng chạy dưới `root`, kẻ tấn công sẽ lập tức chiếm toàn quyền máy chủ, sửa cấu hình hệ thống, đọc khóa SSH và đánh cắp toàn bộ dữ liệu. Chạy dưới user hạn chế (`deploy`) và khóa quyền file `.env` (`chmod 600`) giúp thu hẹp tối đa bán kính thiệt hại.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Ngoài DNS, Firewall, Nginx, HTTPS và `systemd`/PM2, còn 2 yếu tố sống còn nào bạn PHẢI thiết lập ngay ngày đầu tiên đưa VPS lên Production để không "mất trắng sự nghiệp"?',
      expectedPoints:
        '(1) **Sao lưu Database tự động ra ngoài máy chủ (Off-site Backup)**: định kỳ `pg_dump` mã hóa đẩy lên S3/Cloudflare R2 kèm **diễn tập khôi phục định kỳ** để dù VPS cháy ổ cứng hay bị khóa tài khoản vẫn cứu được 100% dữ liệu khách hàng; (2) **Giám sát & Cảnh báo chủ động (Monitoring & Alerting)**: theo dõi Uptime từ bên ngoài, dung lượng ổ đĩa (cảnh báo mốc 80% trước khi đầy disk làm sập DB), RAM/CPU và ngày hết hạn chứng chỉ SSL.',
    },
  ],
};

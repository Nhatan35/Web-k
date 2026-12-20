import type { Lesson } from '../../types';

export const m7_06_deploy_vps: Lesson = {
  slug: 'm7-06-deploy-vps',
  module: 7,
  order: 6,
  code: '7.6',
  title: 'Đưa web lên mạng thật: VPS + Tên miền + HTTPS',
  subtitle: 'Từ localhost ra toàn thế giới: so sánh VPS vs PaaS, trỏ bản ghi DNS A/CNAME, khóa Firewall UFW (80/443), dựng Nginx Reverse Proxy, cấp HTTPS tự gia hạn bằng Certbot và chạy app bền bỉ với PM2/systemd.',
  minutes: 20,
  level: 'intermediate',
  outcomes: [
    'So sánh đúng ưu/nhược điểm giữa PaaS (Vercel, Render, Fly.io) và tự quản trị VPS (DigitalOcean, AWS EC2, Viettel Cloud)',
    'Trỏ chính xác bản ghi DNS (`A`, `CNAME`) từ nhà cung cấp tên miền về địa chỉ IP tĩnh của VPS',
    'Khóa chặt bảo mật máy chủ bằng SSH Key và Firewall `ufw` (chỉ mở cổng 22, 80, 443)',
    'Vận hành trọn bộ chuỗi Production: `systemd`/`PM2` chạy app nội bộ → `Nginx` Reverse Proxy → `Certbot` Let\'s Encrypt HTTPS tự gia hạn',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Người dùng Internet', sublabel: 'https://myshop.vn', x: 115, y: 230 },
    { id: 'dns', kind: 'dns', label: 'DNS (Cloudflare)', sublabel: 'A: myshop.vn → 103.56.1.9', x: 320, y: 100 },
    { id: 'fw', kind: 'router', label: 'Firewall (UFW)', sublabel: 'Mở 80, 443, 22 · Chặn 3000!', x: 420, y: 230 },
    { id: 'nginx', kind: 'lb', label: 'Nginx + Certbot', sublabel: 'HTTPS :443 (Let\'s Encrypt)', x: 645, y: 230 },
    { id: 'app', kind: 'server', label: 'Node App (PM2/systemd)', sublabel: '127.0.0.1:3000 · Auto-restart', x: 865, y: 230 },
    { id: 'dev', kind: 'terminal', label: 'Máy Dev (SSH Key)', sublabel: 'Triển khai qua cổng 22', x: 420, y: 370 },
  ],
  edges: [
    { from: 'user', to: 'dns', label: '1. Tra IP myshop.vn', dashed: true },
    { from: 'user', to: 'fw', label: '2. HTTPS :443' },
    { from: 'fw', to: 'nginx', label: 'Cho phép :80/:443' },
    { from: 'nginx', to: 'app', label: 'Proxy nội bộ :3000' },
    { from: 'dev', to: 'fw', label: 'SSH Key :22', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Web chạy ngon ở `localhost:3000`, nhưng tắt terminal là chết và không ai vào được!',
      shortTitle: 'Chỉ ở Local',
      phase: 'problem',
      body: 'Máy tính cá nhân nằm sau NAT Wi-Fi, không có IP công cộng cố định, tắt máy là sập web. Ngay cả khi thuê được VPS mà chỉ chạy lệnh `node server.js`, đóng cửa sổ SSH là tiến trình chết ngay — và truy cập bằng `http://103.56.1.9:3000` vừa xấu vừa không có HTTPS!',
      visibleNodes: ['user', 'app', 'dev'],
      highlight: ['app'],
      packets: [
        { from: 'user', to: 'app', type: 'error', label: 'Không truy cập được localhost!' },
        { from: 'dev', to: 'app', type: 'lost', label: 'Tắt SSH → App chết luôn' },
      ],
      metrics: { 'Địa chỉ': 'localhost:3000 (chỉ mình thấy)', 'Uptime': '0% khi tắt máy' },
    },
    {
      title: 'Bước 1: Thuê VPS có IP tĩnh & Trỏ bản ghi DNS A / CNAME',
      shortTitle: 'Trỏ DNS',
      phase: 'setup',
      body: 'Sau khi tạo VPS Ubuntu có IP tĩnh `103.56.1.9`, vào trang quản trị tên miền tạo bản ghi **`A`: `myshop.vn` → `103.56.1.9`** và **`CNAME`: `www` → `myshop.vn`**. Chỉ vài phút sau, cả thế giới gõ `myshop.vn` sẽ phân giải ra đúng máy chủ của bạn!',
      visibleNodes: ['user', 'dns', 'fw'],
      highlight: ['dns'],
      packets: [
        { from: 'user', to: 'dns', type: 'dns', label: 'A myshop.vn?' },
        { from: 'dns', to: 'user', type: 'response', label: '103.56.1.9 (TTL 300s)' },
      ],
      metrics: { 'Bản ghi A': 'Domain gốc → IPv4', 'Bản ghi CNAME': 'www → domain gốc' },
    },
    {
      title: 'Bước 2: Khóa chặt VPS bằng SSH Key & Tường lửa UFW',
      shortTitle: 'Khóa UFW',
      phase: 'setup',
      body: 'Ngay khi thuê VPS, bot tự động trên Internet sẽ quét mật khẩu root sau đúng 30 giây! Phải tắt đăng nhập mật khẩu SSH (chỉ dùng **SSH Key**), tạo user thường và bật **UFW** (`default deny incoming`): chỉ mở đúng 3 cổng `22` (SSH), `80` (HTTP), `443` (HTTPS) — khóa chết cổng `3000` và `5432` (DB)!',
      visibleNodes: ['dev', 'fw', 'nginx'],
      highlight: ['fw', 'dev'],
      packets: [
        { from: 'dev', to: 'fw', type: 'syn', label: 'SSH Key :22 (Allowed)' },
        { from: 'fw', to: 'nginx', type: 'request', label: 'Chỉ mở :80 & :443' },
      ],
      metrics: { 'Cổng mở': '22, 80, 443', 'Cổng 3000 & DB': 'Bị UFW khóa kín 100%' },
    },
    {
      title: 'Bước 3: Chạy App bền bỉ 24/7 bằng PM2 hoặc systemd',
      shortTitle: 'PM2/systemd',
      phase: 'solution',
      body: 'Tuyệt đối không chạy app trực tiếp trong cửa sổ terminal. Dùng **PM2** (`pm2 start` + `pm2 startup`) hoặc **`systemd` service** của Linux để app chạy nền dưới quyền user thường ở `127.0.0.1:3000`: nếu code bị lỗi crash hoặc VPS khởi động lại, hệ thống tự bật app lên lại sau 1 giây!',
      visibleNodes: ['nginx', 'app'],
      highlight: ['app'],
      packets: [
        { from: 'nginx', to: 'app', type: 'request', label: 'proxy_pass http://127.0.0.1:3000' },
        { from: 'app', to: 'nginx', type: 'response', label: '200 OK (Luôn sống 24/7)' },
      ],
      metrics: { 'Auto-restart': 'Tự bật lại khi crash/reboot', 'Bind IP': '127.0.0.1 (chỉ nội bộ)' },
    },
    {
      title: 'Bước 4: Cấp chứng chỉ HTTPS miễn phí & tự gia hạn với Certbot (Let\'s Encrypt)',
      shortTitle: 'Certbot SSL',
      phase: 'solution',
      body: 'Chạy đúng 1 lệnh `sudo certbot --nginx -d myshop.vn -d www.myshop.vn`. **Certbot** tự xác minh quyền sở hữu tên miền qua thử thách HTTP-01 ở cổng 80, tải chứng chỉ TLS miễn phí từ **Let\'s Encrypt**, tự sửa file Nginx chuyển hướng `80 → 443` và cài lịch tự động gia hạn mỗi 60 ngày!',
      visibleNodes: ['user', 'fw', 'nginx', 'app'],
      highlight: ['nginx'],
      packets: [
        { from: 'user', to: 'fw', type: 'syn', label: 'HTTPS :443 (Ổ khóa xanh!)' },
        { from: 'fw', to: 'nginx', type: 'request', label: 'Giải mã TLS 1.3' },
        { from: 'nginx', to: 'app', type: 'request', label: 'HTTP :3000 nội bộ' },
        { from: 'app', to: 'user', type: 'response', label: 'Website bảo mật toàn trình' },
      ],
      metrics: { 'Chi phí SSL': '0 đồng (Let\'s Encrypt)', 'Tự gia hạn': 'systemd timer / cron' },
    },
    {
      title: 'Tổng kết: Một quy trình đưa web lên mạng chuẩn chỉnh từ đầu đến cuối!',
      shortTitle: 'Lên sóng!',
      phase: 'recap',
      body: 'Toàn bộ những gì bạn học suốt 7 module đã ghép lại thành một cỗ máy hoàn chỉnh: **DNS** chỉ đường → **UFW** canh cửa → **Nginx + Let\'s Encrypt** giải mã HTTPS & nén dữ liệu → **PM2/systemd** giữ ứng dụng sống bền bỉ 24/7!',
      visibleNodes: ['user', 'dns', 'fw', 'nginx', 'app', 'dev'],
      highlight: ['dns', 'fw', 'nginx', 'app'],
      packets: [
        { from: 'user', to: 'dns', type: 'dns', label: 'myshop.vn' },
        { from: 'user', to: 'fw', type: 'request', label: 'HTTPS' },
        { from: 'nginx', to: 'app', type: 'response', label: 'Live Production!' },
      ],
      metrics: { 'Trạng thái': 'Production Ready', 'Bảo mật': 'SSH Key + UFW + TLS 1.3' },
    },
  ],
  theory: {
    intro:
      'Khoảnh khắc một dự án rời khỏi `localhost` và chạy mượt mà dưới tên miền thật kèm ổ khóa `https://` là cột mốc lớn của mọi kỹ sư web. Biết tự dựng VPS giúp bạn hiểu tận gốc hạ tầng Linux thay vì chỉ bấm nút trên nền tảng đóng gói sẵn.',
    beginnerAnalogy: {
      headline: 'Đưa web lên mạng thật giống như "Mở một cửa hàng ngoài mặt phố thật"!',
      story:
        '- Làm code ở **`localhost`** giống như bạn tự tập pha cà phê ngon trong bếp nhà mình — bạn bè ngoài phố không thể vào mua được.\n- **Thuê PaaS (Vercel / Render)** giống như thuê 1 gian hàng trong trung tâm thương mại Vincom: điện, nước, bảo vệ, biển hiệu có người lo hết, chỉ việc mang máy pha cà phê vào bán (nhanh gọn nhưng tiền thuê tăng nhanh khi đông khách).\n- **Thuê VPS (Máy chủ ảo Linux)** giống như thuê nguyên 1 căn nhà mặt phố trống: rẻ hơn và toàn quyền tùy biến, nhưng bạn phải tự làm 4 việc:\n  1. **Trỏ DNS (`A`/`CNAME`)**: Đăng ký số nhà lên Google Maps để khách gõ tên quán là tìm ra đúng địa chỉ.\n  2. **Khóa Firewall (`UFW`)**: Xây tường khóa kín cửa sổ, cửa hậu (cổng DB, cổng 3000), chỉ mở đúng cửa chính đón khách (cổng 80/443) và cửa nhân viên có thẻ từ (SSH Key cổng 22).\n  3. **Chạy PM2 / systemd**: Thuê quản lý trực 24/7 — pha chế lỡ ngất xỉu là lập tức có người thế ca trong 1 giây!\n  4. **Nginx + Certbot HTTPS**: Đặt quầy lễ tân xịn ngoài cửa chính, có giấy phép kinh doanh chính chủ tự động gia hạn mỗi 3 tháng.',
      mapping: [
        { realLife: 'Đăng ký tên quán gắn vào số nhà trên Google Maps', techConcept: 'DNS Record (`A` / `CNAME`)', meaning: 'Ánh xạ tên miền dễ nhớ (`myshop.vn`) sang IP tĩnh của VPS.' },
        { realLife: 'Khóa kín cửa hậu & cửa sổ, chỉ mở cửa chính', techConcept: 'Firewall `ufw` (mở 22, 80, 443)', meaning: 'Chặn mọi truy cập trái phép vào cổng ứng dụng nội bộ và Database.' },
        { realLife: 'Quản lý trực 24/7 tự động gọi người thay ca khi có sự cố', techConcept: '`PM2` hoặc Linux `systemd`', meaning: 'Giữ tiến trình web chạy nền liên tục, tự khởi động lại khi crash hoặc reboot.' },
        { realLife: 'Giấy phép chính chủ miễn phí tự động gia hạn định kỳ', techConcept: 'Certbot + Let\'s Encrypt', meaning: 'Cấp và gia hạn chứng chỉ TLS/HTTPS hoàn toàn tự động qua chuẩn ACME.' },
      ],
    },
    sections: [
      {
        heading: 'Khi nào chọn PaaS (Vercel / Render / Fly.io) vs tự thuê VPS?',
        paragraphs: ['Một kỹ sư giỏi không bao giờ giáo điều — hãy chọn công cụ tối ưu nhất cho giai đoạn phát triển và ngân sách của dự án:'],
        table: {
          headers: ['Tiêu chí', 'PaaS (Vercel, Render, Railway, Fly.io)', 'VPS (DigitalOcean, Hetzner, EC2, Cloud VN)'],
          rows: [
            ['Tốc độ ra mắt', 'Cực nhanh (~5 phút: nối GitHub là tự build & cấp HTTPS)', 'Cần tự cài đặt Linux, Nginx, Firewall, CI/CD (30–60 phút)'],
            ['Chi phí khi mở rộng', 'Miễn phí/rẻ lúc nhỏ, nhưng **đắt rất nhanh** khi tăng RAM, băng thông hoặc chạy nhiều service', '**Cực kỳ tối ưu chi phí** (VD: 5–10 USD/tháng đã có 2–4 GB RAM chạy chung nhiều app)'],
            ['Quyền kiểm soát', 'Bị giới hạn (timeout serverless, không tùy chỉnh kernel, hạn chế WebSocket/background job)', 'Toàn quyền root: cài bất kỳ DB, Redis, Docker, Cron, Worker nào tùy thích'],
            ['Trách nhiệm vận hành', 'Nhà cung cấp lo bản vá OS, SSL, auto-scaling', 'Bạn tự chịu trách nhiệm vá bảo mật OS, backup DB, giám sát ổ đĩa & RAM'],
            ['Phù hợp nhất cho', 'Landing page, Frontend Next.js, MVP khởi nghiệp cần tốc độ tối đa', 'Backend phức tạp, WebSocket, Docker Compose, tối ưu chi phí dài hạn, học sâu hệ thống'],
          ],
        },
      },
      {
        heading: 'Checklist 5 lệnh vàng dựng VPS Ubuntu Production sạch sẽ',
        paragraphs: [
          'Chuỗi lệnh thực chiến từ lúc đăng nhập VPS trắng tới khi website chạy HTTPS điểm A+ trên SSL Labs:',
        ],
        code: {
          language: 'bash',
          caption: 'Quy trình triển khai chuẩn trên Ubuntu 24.04 LTS',
          content: `# 1. Cập nhật gói bảo mật & cài Nginx, UFW, Certbot
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx ufw certbot python3-certbot-nginx

# 2. Khóa Firewall UFW (LUÔN mở SSH trước khi bấm enable kẻo tự nhốt mình!)
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'   # Mở cổng 80 và 443
sudo ufw enable

# 3. Chạy ứng dụng Node.js bền bỉ bằng systemd (hoặc PM2)
pm2 start dist/server.js --name myshop-api
pm2 save && pm2 startup       # Tự bật lại khi VPS reboot

# 4. Kiểm tra cú pháp Nginx & kích hoạt HTTPS Let's Encrypt tự gia hạn
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d myshop.vn -d www.myshop.vn

# 5. Kiểm tra thử kịch bản tự gia hạn chứng chỉ (Dry Run)
sudo certbot renew --dry-run`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Tự khóa nhốt chính mình ngoài VPS khi bật Firewall UFW!',
        scenario: 'Chạy lệnh `sudo ufw default deny incoming` rồi bấm `sudo ufw enable` mà QUÊN chạy `sudo ufw allow OpenSSH` (cổng 22) trước đó.',
        impact: 'Ngay khi phiên SSH hiện tại bị ngắt, bạn mất hoàn toàn quyền đăng nhập SSH vào máy chủ của chính mình!',
        mitigation: 'Luôn chạy `sudo ufw allow 22/tcp` (hoặc cổng SSH tùy chỉnh) trước `ufw enable` và kiểm tra bằng `sudo ufw status`. Nếu lỡ bị nhốt, phải đăng nhập qua Web Console (VNC) trên trang quản trị Cloud để gỡ.',
      },
      {
        title: 'Docker âm thầm vượt qua (bypass) tường lửa UFW!',
        scenario: 'Bạn đã bật UFW chặn cổng `5432` của PostgreSQL, nhưng lại chạy lệnh `docker run -p 5432:5432 postgres`.',
        impact: 'Docker tự chèn quy tắc vào chuỗi `DOCKER` của `iptables` đứng TRƯỚC chuỗi `UFW`, khiến cổng PostgreSQL 5432 vẫn bị mở toang ra toàn Internet bất chấp UFW!',
        mitigation: 'Khi dùng Docker trên VPS, luôn gắn tường minh loopback: `-p 127.0.0.1:5432:5432` cho các dịch vụ nội bộ (DB, Redis, App) thay vì `-p 5432:5432`!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách giữ ứng dụng chạy liên tục và xử lý file Log trên VPS',
        junior: 'Chạy app bằng `nohup node app.js > out.log &` bằng quyền `root` → vài tháng sau file `out.log` phình to 40 GB làm đầy 100% ổ đĩa cứng và treo cứng cả PostgreSQL lẫn SSH!',
        senior: 'Chạy app dưới user riêng không có quyền root bằng `systemd` (hoặc `pm2` + `pm2-logrotate`), giới hạn dung lượng log tự xoay vòng (`logrotate`) và đặt cảnh báo khi ổ đĩa vượt 80%.',
      },
      {
        topic: 'Quản lý chứng chỉ SSL/TLS trên máy chủ tự vận hành',
        junior: 'Tự tạo chứng chỉ thủ công rồi ghi lịch nhắc trong điện thoại 90 ngày sau vào SSH gia hạn tay — đến đúng ngày lễ quên gia hạn khiến khách hàng thấy cảnh báo đỏ "Trang web không an toàn"!',
        senior: 'Dùng **Certbot** (hoặc **Caddy** tự động 100% HTTPS không cần cấu hình), xác nhận `systemd timer` chạy tự gia hạn mỗi ngày kèm công cụ giám sát hết hạn SSL cảnh báo trước 14 ngày.',
      },
    ],
    myths: [
      {
        myth: 'Chứng chỉ SSL miễn phí của Let\'s Encrypt kém an toàn hơn chứng chỉ trả phí hàng triệu đồng/năm.',
        truth:
          'Về mặt **mã hóa đường truyền TLS**, chứng chỉ Let\'s Encrypt dùng cùng thuật toán mã hóa (ECDSA / RSA 2048-bit + TLS 1.3) nên an toàn **100% tương đương** chứng chỉ trả phí! Chứng chỉ trả phí chủ yếu chỉ khác ở thời hạn dài hơn hoặc giấy xác minh pháp nhân doanh nghiệp (OV/EV).',
      },
    ],
    references: [
      { label: 'Let\'s Encrypt — How It Works (ACME Protocol)', url: 'https://letsencrypt.org/how-it-works/' },
      { label: 'Ubuntu Docs — UFW (Uncomplicated Firewall)', url: 'https://help.ubuntu.com/community/UFW' },
      { label: 'EFF Certbot — Official Instructions for Nginx on Ubuntu', url: 'https://certbot.eff.org/' },
    ],
  },
  realWorld: [
    {
      app: 'Các sản phẩm SaaS & Startup công nghệ Việt Nam',
      tag: 'Tối ưu chi phí hạ tầng',
      title: 'Di chuyển từ PaaS tốn 400 USD/tháng về 2 VPS Linux + Docker chỉ còn 40 USD/tháng',
      story:
        'Rất nhiều startup giai đoạn đầu chạy trên PaaS rất tiện, nhưng khi sản phẩm có 20.000 người dùng hoạt động kèm WebSocket, Cronjob và Database lớn, hóa đơn băng thông và phụ phí dịch vụ tăng vọt lên hàng trăm USD/tháng. Chuyển về cặp VPS đặt tại Singapore/Việt Nam chạy Nginx + Certbot + Docker + Backup tự động lên S3 giúp giảm tới 80–90% chi phí hạ tầng mà độ trễ về Việt Nam lại thấp hơn hẳn.',
      takeaway: 'Hiểu sâu cách dựng và bảo mật VPS giúp bạn tự chủ hoàn toàn về kỹ thuật lẫn chi phí.',
    },
  ],
  lab: {
    summary: 'Kiểm tra bản ghi DNS thực tế, thử xác minh chứng chỉ TLS của một trang web và viết file cấu hình `systemd` chuẩn để giữ ứng dụng chạy 24/7 trên Linux.',
    tools: ['Terminal', 'nslookup / dig', 'openssl / curl'],
    steps: [
      {
        title: 'Kiểm tra bản ghi A và CNAME của một tên miền thực tế',
        instruction: 'Dùng `nslookup` (hoặc `dig`) kiểm tra tên miền gốc trỏ về IP nào và subdomain `www` có phải `CNAME` hay không.',
        command: 'nslookup -type=A github.com',
        expectedOutput: 'Non-authoritative answer:\nName: github.com\nAddress: 20.205.243.166',
      },
      {
        title: 'Kiểm tra ngày hết hạn & đơn vị cấp chứng chỉ SSL của một website',
        instruction: 'Dùng `curl -vI` để quan sát tổ chức cấp phát (`issuer`, ví dụ Let\'s Encrypt) và ngày hết hạn (`expire date`).',
        command: 'curl.exe -vI https://letsencrypt.org 2>&1 | findstr /I "issuer expire subject"',
        expectedOutput: '*  subject: CN=letsencrypt.org\n*  expire date: ...\n*  issuer: C=US; O=Let\'s Encrypt; ...',
        tip: 'Trên macOS/Linux, thay `findstr /I` bằng `grep -iE "issuer|expire|subject"`.',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng Certbot xác thực theo chuẩn HTTP-01, cổng `80` vẫn cần mở dù website bạn ép 100% khách dùng HTTPS ở cổng `443`?',
      'Sự khác biệt giữa việc giữ app chạy bằng `PM2` và bằng Linux `systemd` trực tiếp là gì?',
    ],
  },
  quiz: [
    {
      id: 'm7-06-q1',
      kind: 'single',
      prompt: 'Để trỏ tên miền gốc (`myshop.vn`) về địa chỉ IPv4 tĩnh `103.56.1.9` của VPS, bạn phải tạo loại bản ghi DNS nào?',
      options: ['Bản ghi MX', 'Bản ghi A', 'Bản ghi TXT', 'Bản ghi PTR'],
      correctIndex: 1,
      explanation: 'Bản ghi `A` (Address) ánh xạ tên miền sang địa chỉ IPv4. (`AAAA` cho IPv6, `CNAME` cho bí danh trỏ sang tên miền khác).',
    },
    {
      id: 'm7-06-q2',
      kind: 'single',
      prompt: 'Trên một VPS chạy Nginx Reverse Proxy đứng trước ứng dụng Node.js ở cổng `3000` và PostgreSQL ở cổng `5432`, bộ cổng vào (incoming) nào nên được mở trên Firewall UFW?',
      options: [
        'Mở tất cả các cổng từ 1 đến 65535 cho dễ kết nối',
        'Chỉ mở 22 (SSH), 80 (HTTP) và 443 (HTTPS); đóng chặt 3000 và 5432',
        'Chỉ mở cổng 3000 và 5432, đóng cổng 80 và 443',
        'Đóng tất cả kể cả cổng 22 rồi bật UFW',
      ],
      correctIndex: 1,
      explanation: 'Áp dụng nguyên tắc đặc quyền tối thiểu: chỉ mở cổng thiết yếu ra Internet (22, 80, 443); Node.js và DB chỉ lắng nghe trên `127.0.0.1` nội bộ.',
    },
    {
      id: 'm7-06-q3',
      kind: 'incident',
      context: 'Một lập trình viên triển khai PostgreSQL trên VPS Ubuntu bằng lệnh `docker run -d -p 5432:5432 postgres` dù trước đó đã cấu hình `ufw default deny incoming` và chỉ cho phép 22, 80, 443. Hai ngày sau, toàn bộ dữ liệu Database bị hacker từ nước ngoài quét thấy và mã hóa tống tiền!',
      prompt: 'Vì sao UFW không chặn được kết nối tới cổng 5432 của container Docker?',
      options: [
        'Vì UFW không hoạt động trên Ubuntu',
        'Vì Docker tự động chỉnh sửa `iptables` chen lên trước quy tắc của UFW; cần gắn `-p 127.0.0.1:5432:5432` thay vì `-p 5432:5432`',
        'Vì PostgreSQL tự mở cổng 443',
        'Vì thiếu chứng chỉ Certbot',
      ],
      correctIndex: 1,
      explanation: 'Cú pháp `-p 5432:5432` của Docker mặc định bind vào `0.0.0.0` và chèn luật DNAT vượt mặt UFW. Bắt buộc thêm `127.0.0.1:` cho dịch vụ nội bộ!',
    },
    {
      id: 'm7-06-q4',
      kind: 'single',
      prompt: 'Vì sao KHÔNG được chạy ứng dụng Node.js production đơn thuần bằng lệnh `node server.js` trực tiếp trong cửa sổ SSH?',
      options: [
        'Vì Node.js không hỗ trợ SSH',
        'Vì khi đóng cửa sổ SSH (tín hiệu SIGHUP), hoặc app crash / VPS khởi động lại, ứng dụng sẽ chết hẳn không tự bật lại — cần trình quản lý tiến trình như `PM2` hoặc `systemd`',
        'Vì lệnh đó chỉ chạy được trên Windows',
        'Vì Nginx không kết nối được tới tiến trình chạy từ SSH',
      ],
      correctIndex: 1,
      explanation: '`systemd` hoặc `PM2` (kèm `pm2 startup`) đảm bảo tiến trình chạy daemon nền, tự khởi động lại tức thì khi crash và khi máy chủ reboot.',
    },
    {
      id: 'm7-06-q5',
      kind: 'single',
      prompt: 'Chứng chỉ SSL miễn phí của Let\'s Encrypt chỉ có thời hạn 90 ngày nhằm mục đích gì và làm sao không bị quên gia hạn?',
      options: [
        'Để ép người dùng mua bản trả phí; phải tự SSH vào gia hạn tay mỗi tháng',
        'Để giảm thiểu rủi ro khi lộ private key và khuyến khích tự động hóa hoàn toàn việc gia hạn bằng `certbot renew` qua `systemd timer` / cron',
        'Vì chuẩn TLS 1.3 cấm chứng chỉ dài hơn 90 ngày',
        'Vì ổ đĩa VPS không lưu được chứng chỉ lâu hơn',
      ],
      correctIndex: 1,
      explanation: 'Let\'s Encrypt thiết kế vòng đời ngắn 90 ngày kết hợp giao thức ACME tự động gia hạn (mặc định gia hạn khi còn dưới 30 ngày) để vừa an toàn vừa không tốn công vận hành tay.',
    },
  ],
  interview: [
    {
      question: 'Nếu bạn vừa trỏ bản ghi DNS `A` về IP VPS mới nhưng bấm mở trình duyệt vẫn thấy trang web cũ, những nguyên nhân nào có thể gây ra và kiểm tra thế nào?',
      answer:
        'Nguyên nhân phổ biến nhất là **DNS Caching (TTL)** ở nhiều tầng: cache trình duyệt, cache hệ điều hành, cache router và cache Recursive Resolver của ISP. Kiểm tra chính xác bản ghi thực tế bằng cách hỏi trực tiếp máy chủ DNS gốc hoặc Google/Cloudflare (`dig @1.1.1.1 myshop.vn A`), tránh bị đánh lừa bởi cache máy cục bộ.',
    },
    {
      question: 'Làm sao cấp chứng chỉ HTTPS wildcard (`*.myshop.vn`) với Let\'s Encrypt khi thử thách HTTP-01 không hỗ trợ?',
      answer:
        'Chứng chỉ Wildcard bắt buộc dùng thử thách **DNS-01**: Certbot tự động gọi API của nhà cung cấp DNS (ví dụ Cloudflare API Token) để tạo bản ghi tạm `_acme-challenge.myshop.vn` dạng `TXT`, chứng minh quyền kiểm soát toàn bộ vùng DNS rồi tự xóa sau khi nhận chứng chỉ.',
    },
  ],
  deliverable: {
    title: 'Viết file Linux `systemd` Unit chuẩn Production để chạy Backend Node.js bền bỉ trên VPS',
    brief: `Thay vì cài thêm công cụ ngoài, hãy viết file \`/etc/systemd/system/myshop.service\` để quản lý ứng dụng \`/srv/myshop/dist/server.js\` với các yêu cầu:
1) Chạy dưới user thường \`deploy\` (tuyệt đối không chạy bằng \`root\`)
2) Tự động khởi động lại sau 3 giây nếu app bị crash (\`Restart=always\`)
3) Đọc biến môi trường bí mật từ file \`/srv/myshop/.env\` và khởi động cùng máy chủ (\`multi-user.target\`).
Kèm theo 2 lệnh kích hoạt và xem log realtime của service.`,
    rubric: [
      '35% Khai báo đủ 3 phần `[Unit]`, `[Service]`, `[Install]` với `After=network.target` và `WantedBy=multi-user.target`',
      '35% Cấu hình đúng `User=deploy`, `WorkingDirectory`, `EnvironmentFile`, `Restart=always`, `RestartSec=3`',
      '30% Ghi đúng lệnh `systemctl enable --now myshop` và `journalctl -u myshop -f` để xem log',
    ],
    sampleSolution: `\`\`\`ini
# /etc/systemd/system/myshop.service
[Unit]
Description=MyShop Node.js Production API
After=network.target

[Service]
Type=simple
User=deploy
WorkingDirectory=/srv/myshop
EnvironmentFile=/srv/myshop/.env
ExecStart=/usr/bin/node /srv/myshop/dist/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
\`\`\`
**Lệnh kích hoạt & theo dõi log:**
- \`sudo systemctl daemon-reload && sudo systemctl enable --now myshop\`
- \`sudo journalctl -u myshop -f\``,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Tại sao việc cấp quyền `root` chạy tiến trình ứng dụng web Node.js/Python lại cực kỳ nguy hiểm ngay cả khi đã bật tường lửa UFW?',
      expectedPoints: 'Nếu ứng dụng có 1 lỗ hổng thực thi mã từ xa (RCE) hoặc đọc file tùy ý (Path Traversal) đi qua cổng 443 hợp lệ, kẻ tấn công sẽ kế thừa ngay quyền `root` → chiếm toàn quyền máy chủ, cài backdoor, đọc khóa SSH và đánh cắp toàn bộ dữ liệu. Chạy bằng user hạn chế (`deploy`/`www-data`) sẽ khoanh vùng bán kính thiệt hại.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Ngoài Firewall, Nginx, HTTPS và PM2/systemd, còn 2 yếu tố sống còn nào bạn PHẢI thiết lập ngay ngày đầu tiên đưa VPS lên production để không "mất trắng sự nghiệp"?',
      expectedPoints: '(1) **Sao lưu Database tự động ra ngoài máy chủ (Off-site Backup)**: định kỳ `pg_dump` mã hóa đẩy lên S3/Cloudflare R2 và **diễn tập khôi phục định kỳ** (nếu VPS cháy ổ cứng hay bị khóa tài khoản vẫn cứu được dữ liệu); (2) **Giám sát & Cảnh báo (Monitoring/Alerting)**: theo dõi Uptime, dung lượng ổ đĩa (đầy disk = sập DB), RAM/CPU và ngày hết hạn SSL.',
    },
  ],
};

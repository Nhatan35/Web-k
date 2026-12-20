import type { Lesson } from '../../types';

export const m7_02_lb: Lesson = {
  slug: 'm7-02-lb',
  module: 7,
  order: 2,
  code: '7.2',
  title: 'Load Balancer — cân bằng tải',
  subtitle: 'Chia đều hàng trăm nghìn request Flash Sale 12.12 bằng Round-Robin, Weighted, Least-Connections, IP Hash; phân biệt L4 vs L7 Load Balancer và cơ chế Health Check.',
  minutes: 18,
  level: 'intermediate',
  simulator: 'lb-sim',
  outcomes: [
    'Hiểu giới hạn Scale-Up (nâng cấp 1 máy) và lý do bắt buộc dùng Scale-Out + Load Balancer',
    'Chọn đúng thuật toán cân bằng tải: Round-Robin, Weighted, Least-Connections, IP Hash',
    'Phân biệt Load Balancer tầng 4 (L4 TCP/UDP) và tầng 7 (L7 HTTP/HTTPS)',
    'Hiểu cơ chế Active & Passive Health Check tự động cô lập máy chủ hỏng không làm rớt khách',
  ],
  nodes: [
    { id: 'users', kind: 'browser', label: 'Khách Flash Sale', sublabel: '100.000 req/giây', x: 120, y: 230 },
    { id: 'lb', kind: 'lb', label: 'Load Balancer', sublabel: 'L4 / L7 + Health Check', x: 420, y: 230 },
    { id: 's1', kind: 'server', label: 'App Server #1', sublabel: '8 vCPU · Healthy', x: 810, y: 100 },
    { id: 's2', kind: 'server', label: 'App Server #2', sublabel: '8 vCPU · Healthy', x: 810, y: 230 },
    { id: 's3', kind: 'server', label: 'App Server #3', sublabel: 'Bị sập (500/Timeout)', x: 810, y: 360 },
  ],
  edges: [
    { from: 'users', to: 'lb', label: 'HTTPS Flash Sale 12.12' },
    { from: 'lb', to: 's1', label: 'Chia tải #1' },
    { from: 'lb', to: 's2', label: 'Chia tải #2' },
    { from: 'lb', to: 's3', label: 'Health Check thất bại', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Đúng 00:00 Flash Sale 12.12, 1 máy chủ duy nhất lập tức "cháy CPU"!',
      shortTitle: 'Quá tải 1 máy',
      phase: 'problem',
      body: 'Một máy chủ dù nâng RAM lên 256 GB (**Scale-Up / Vertical Scaling**) vẫn có trần giới hạn vật lý và là điểm chết duy nhất (**Single Point of Failure**): máy đó sập là cả sàn thương mại điện tử sập theo!',
      visibleNodes: ['users', 's1'],
      highlight: ['s1'],
      packets: [
        { from: 'users', to: 's1', type: 'request', label: '100.000 req/s ập tới!' },
        { from: 's1', to: 'users', type: 'error', label: '503 Service Unavailable' },
      ],
      metrics: { 'CPU Server #1': '100% (Treo)', 'Khả năng chịu lỗi': '0% (SPOF)' },
    },
    {
      title: 'Giải pháp: Nhân bản nhiều máy (Scale-Out) & đặt Load Balancer điều phối',
      shortTitle: 'Scale-Out',
      phase: 'setup',
      body: 'Thay vì mua 1 siêu máy tính đắt đỏ, ta nhân bản thành cụm 3 (hoặc 300) máy chủ giống hệt nhau (**Horizontal Scaling**). **Load Balancer (LB)** đứng trước nhận toàn bộ lưu lượng và phân phát công việc hợp lý cho từng máy.',
      visibleNodes: ['users', 'lb', 's1', 's2', 's3'],
      highlight: ['lb'],
      packets: [
        { from: 'users', to: 'lb', type: 'request', label: 'Traffic vào 1 VIP duy nhất' },
        { from: 'lb', to: 's1', type: 'request', label: 'Req #1' },
        { from: 'lb', to: 's2', type: 'request', label: 'Req #2' },
        { from: 'lb', to: 's3', type: 'request', label: 'Req #3' },
      ],
      metrics: { 'Thuật toán': 'Round-Robin (1→2→3)', 'Tải mỗi máy': 'Giảm xuống còn 1/3' },
    },
    {
      title: 'Chọn thuật toán chia tải: Least-Connections & Weighted',
      shortTitle: 'Thuật toán LB',
      phase: 'solution',
      body: 'Nếu có request nặng (xuất báo cáo mất 5s) lẫn request nhẹ (xem giá mất 5ms), `Round-Robin` sẽ làm 1 máy nghẽn ứ. **`Least-Connections`** thông minh hơn: luôn giao request mới cho máy đang có **ít kết nối mở nhất**. Còn máy mạnh gấp đôi thì dùng **`Weighted`** (tỉ lệ 2:1).',
      visibleNodes: ['users', 'lb', 's1', 's2'],
      highlight: ['lb', 's2'],
      packets: [
        { from: 'lb', to: 's1', type: 'event', label: 'Đang bận 45 conn' },
        { from: 'lb', to: 's2', type: 'request', label: 'Chỉ 8 conn → Giao việc!' },
      ],
      metrics: { 'Tác vụ nặng/nhẹ lẫn lộn': 'Least-Connections', 'Máy cấu hình lệch': 'Weighted' },
    },
    {
      title: 'Health Check: Tự động phát hiện & loại bỏ Server #3 bị sập!',
      shortTitle: 'Health Check',
      phase: 'solution',
      body: 'Cứ mỗi 5 giây, LB gửi gói kiểm tra `GET /health` (**Active Health Check**). Khi Server #3 không trả `200 OK` 3 lần liên tiếp, LB tự gạch tên #3 khỏi vòng quay và dồn 100% traffic sang #1 và #2 — khách hàng hoàn toàn không bị văng lỗi!',
      visibleNodes: ['users', 'lb', 's1', 's2', 's3'],
      highlight: ['lb', 's3'],
      packets: [
        { from: 'lb', to: 's3', type: 'error', label: 'GET /health → Timeout!' },
        { from: 'lb', to: 's1', type: 'request', label: 'Chuyển 50% tải sang #1' },
        { from: 'lb', to: 's2', type: 'request', label: 'Chuyển 50% tải sang #2' },
      ],
      metrics: { 'Server #3': 'Marked UNHEALTHY', 'Trải nghiệm khách': 'Không gián đoạn (HA)' },
    },
    {
      title: 'L4 (TCP) vs L7 (HTTP): Nhanh siêu tốc hay Thông minh đọc nội dung?',
      shortTitle: 'L4 vs L7',
      phase: 'solution',
      body: '**L4 Load Balancer** chỉ nhìn IP + Cổng (TCP/UDP), chuyển tiếp gói tin siêu nhanh (hàng triệu kết nối/s) nhưng mù nội dung HTTP. **L7 Load Balancer** giải mã HTTPS, đọc được URL `/video`, Header, Cookie để định tuyến cực thông minh.',
      visibleNodes: ['users', 'lb', 's1', 's2'],
      highlight: ['lb'],
      packets: [
        { from: 'users', to: 'lb', type: 'request', label: 'L7 đọc Path /checkout & Cookie' },
        { from: 'lb', to: 's1', type: 'request', label: '/checkout → Cụm Thanh toán' },
        { from: 'lb', to: 's2', type: 'request', label: '/search → Cụm Tìm kiếm' },
      ],
      metrics: { 'L4 (NLB)': 'Siêu tốc, độ trễ < 1 ms', 'L7 (ALB/Nginx)': 'Đọc URL, Header, Cookie' },
    },
    {
      title: 'Tổng kết: Cân bằng tải đi liền với Stateless Backend',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Để LB chia tải tự do sang bất kỳ server nào, tuyệt đối không lưu Session đăng nhập vào RAM riêng từng máy (gây lỗi mất đăng nhập khi đổi máy) — hãy đưa Session ra Redis chung và đặt cụm LB chạy **Active-Passive / Anycast** để chính LB không thành SPOF!',
      visibleNodes: ['users', 'lb', 's1', 's2'],
      highlight: ['lb', 's1', 's2'],
      packets: [
        { from: 'users', to: 'lb', type: 'request', label: 'Request bất kỳ' },
        { from: 'lb', to: 's1', type: 'response', label: 'Stateless OK' },
        { from: 'lb', to: 's2', type: 'response', label: 'Stateless OK' },
      ],
      metrics: { 'Thử ngay': 'Load Balancer Sim ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Một website nhỏ chỉ cần 1 máy chủ, nhưng khi đạt hàng nghìn đến hàng triệu người dùng đồng thời (như đợt săn vé concert hay Flash Sale 12.12), **Load Balancer** là nhạc trưởng bắt buộc giúp hệ thống vừa mở rộng ngang vô hạn, vừa sống sót khi phần cứng hỏng bất ngờ.',
    beginnerAnalogy: {
      headline: 'Load Balancer giống hệt "nhân viên điều phối hàng chờ" ở quầy thu ngân siêu thị ngày Tết!',
      story:
        '- Nếu siêu thị chỉ có **1 quầy thu ngân duy nhất** (1 server), dù thuê nhân viên bấm máy siêu nhanh (Scale-Up) thì đến 29 Tết hàng người vẫn dài ra tận bãi giữ xe — và nếu máy tính tiền đó mất điện là cả siêu thị ngừng bán!\n- Giải pháp là mở **10 quầy thu ngân song song** (Scale-Out) và cử **1 anh nhân viên điều phối đứng đầu hàng** (Load Balancer):\n  - **Round-Robin**: Cứ lần lượt chỉ khách vào quầy 1, quầy 2, quầy 3 rồi quay lại 1.\n  - **Least-Connections**: Thấy quầy 1 đang có khách đẩy 3 xe hàng chất ngất, anh chỉ ngay khách mới sang quầy 4 đang vắng nhất!\n  - **Weighted**: Quầy 2 có 2 nhân viên (máy cấu hình mạnh gấp đôi) nên anh chia lượng khách vào đó gấp đôi quầy 5.\n  - **Health Check**: Anh liên tục ngó các quầy; thấy quầy 3 kẹt giấy in hóa đơn, anh lập tức kéo dây rào chắn quầy 3 lại và hướng khách sang các quầy còn lại.',
      mapping: [
        { realLife: 'Nhân viên điều phối đứng đầu khu thu ngân', techConcept: 'Load Balancer (HAProxy / AWS ALB / Nginx)', meaning: 'Nhận toàn bộ khách vào 1 cổng chung rồi chia hợp lý cho các server.' },
        { realLife: 'Chia khách vào quầy đang ít người xếp hàng nhất', techConcept: 'Least-Connections', meaning: 'Tránh dồn request vào máy đang bận xử lý các tác vụ chậm.' },
        { realLife: 'Kéo rào chắn quầy bị kẹt máy in hóa đơn', techConcept: 'Health Check (Active / Passive)', meaning: 'Tự động cô lập server chết để khách không gặp lỗi 500/Timeout.' },
        { realLife: 'Khách phải quay đúng quầy cũ vì quên gửi đồ ở đó', techConcept: 'Sticky Session (Session Affinity)', meaning: 'Gắn chặt 1 khách vào 1 server cố định — tiện tạm thời nhưng làm lệch tải!' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 4 thuật toán cân bằng tải kinh điển',
        paragraphs: ['Không có thuật toán nào tốt nhất cho mọi bài toán; việc chọn sai có thể khiến một nửa cụm server quá tải trong khi nửa còn lại ngồi chơi:'],
        table: {
          headers: ['Thuật toán', 'Cách hoạt động', 'Khi nào nên dùng?', 'Nhược điểm'],
          rows: [
            ['**Round-Robin**', 'Chia tuần tự 1 → 2 → 3 → 1', 'Các server cấu hình giống nhau, thời gian xử lý mỗi request đồng đều', 'Không biết máy nào đang kẹt request nặng'],
            ['**Weighted Round-Robin**', 'Chia theo trọng số (VD: 3:2:1)', 'Cụm có máy đời mới mạnh hơn lẫn máy đời cũ, hoặc đang Canary Release 10% traffic', 'Vẫn mù trạng thái bận thực tế của từng máy'],
            ['**Least-Connections**', 'Gửi tới máy có ít kết nối đang mở nhất', 'API có độ trễ biến thiên mạnh, WebSocket, upload/download kéo dài', 'Cần theo dõi số kết nối hiện thời (tốn thêm chút tài nguyên LB)'],
            ['**IP Hash / Consistent Hash**', 'Băm IP khách (hoặc User ID) → cố định vào 1 server', 'Cần tận dụng cache cục bộ theo user hoặc ứng dụng cũ chưa tách được Session', 'Gây **Hotspot** nếu hàng nghìn nhân viên công ty dùng chung 1 IP NAT!'],
          ],
        },
      },
      {
        heading: 'Load Balancer Tầng 4 (L4) vs Tầng 7 (L7) trong mô hình OSI',
        paragraphs: [
          'Trong kiến trúc thực tế (ví dụ AWS hay Shopee), các kỹ sư thường kết hợp **L4 ở lớp ngoài cùng** để chịu tải cực lớn và **L7 ở lớp trong** để định tuyến linh hoạt theo nghiệp vụ HTTP:',
        ],
        table: {
          headers: ['Đặc điểm', 'L4 Load Balancer (TCP/UDP)', 'L7 Load Balancer (HTTP/HTTPS/gRPC)'],
          rows: [
            ['Thông tin đọc được', 'Chỉ IP nguồn/đích và Cổng (Port)', 'Đọc trọn vẹn URL Path, Host, Header, Cookie, Method'],
            ['Kết nối TCP', 'Có thể chuyển tiếp gói tin trực tiếp (DSR/NAT), không giải mã TLS', 'Chấm dứt kết nối TCP & TLS của Client, mở kết nối mới tới Backend'],
            ['Hiệu năng / Độ trễ', 'Cực nhanh (hàng triệu PPS, latency sub-millisecond)', 'Tốn CPU hơn do parse HTTP & TLS, nhưng vẫn xử lý hàng trăm nghìn RPS'],
            ['Tính năng nâng cao', 'Chia tải cơ bản cho DB, Redis, Game UDP, MQTT', 'Path-based routing (`/api`, `/img`), Canary theo Header, WAF, nén Gzip'],
            ['Đại diện tiêu biểu', 'AWS NLB, IPVS (LVS), HAProxy (TCP mode)', 'AWS ALB, Nginx, Envoy, Traefik, Cloudflare'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa Sticky Session (IP Hash) gặp mạng NAT công ty / 4G di động',
        scenario: 'Hệ thống bật `IP Hash` để giữ phiên đăng nhập trên RAM từng server. Đúng giờ cao điểm, 20.000 người dùng mạng Viettel 4G đi qua cùng 1 địa chỉ IP CGNAT của nhà mạng.',
        impact: 'Thuật toán băm IP đẩy toàn bộ 20.000 người vào DUY NHẤT Server #1 khiến #1 sập tức thì, trong khi #2, #3, #4 CPU chỉ 5%!',
        mitigation: 'Loại bỏ hoàn toàn Sticky Session bằng cách đưa Session vào **Redis Cluster dùng chung** để chuyển sang `Least-Connections` tự do.',
      },
      {
        title: 'Bẫy Health Check "Sống giả" (Shallow vs Deep Health Check)',
        scenario: 'Endpoint `/health` chỉ trả cứng `200 OK` mà không kiểm tra gì, trong khi Server #2 đã đứt kết nối tới Database — hoặc ngược lại, `/health` query nặng vào DB mỗi 1 giây.',
        impact: 'Nếu quá nông: LB vẫn đẩy khách vào máy đang lỗi DB. Nếu quá sâu (phụ thuộc DB): DB chỉ hơi lag 2 giây khiến TẤT CẢ server đồng loạt fail Health Check và bị LB rút khỏi cụm (Cascading Outage)!',
        mitigation: 'Tách rõ **Liveness** (tiến trình còn sống không?) và **Readiness** (sẵn sàng nhận traffic chưa, kiểm tra nhẹ connection pool nội bộ, không query nặng).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Làm sao để chính Load Balancer không bị sập (SPOF)?',
        junior: 'Cài 1 máy chủ Nginx làm Load Balancer cho 5 máy Backend rồi nghĩ hệ thống đã đạt High Availability (HA)!',
        senior: 'Triển khai tối thiểu **cặp LB dự phòng (Active-Passive với Keepalived/VRRP chia sẻ Virtual IP)** hoặc **Active-Active kết hợp BGP Anycast / DNS nhiều bản ghi A**.',
      },
      {
        topic: 'Deploy phiên bản code mới không làm rớt request đang chạy (Zero-Downtime Deployment)',
        junior: 'Chạy `systemctl restart app` đột ngột trên server khiến hàng trăm khách đang thanh toán bị cắt ngang kết nối (`502 Bad Gateway`).',
        senior: 'Thực hiện **Connection Draining (Graceful Shutdown)**: báo LB ngừng gửi request mới tới Server #1, chờ các request đang chạy hoàn tất (tối đa 30s) rồi mới tắt app và cập nhật bản mới.',
      },
    ],
    myths: [
      {
        myth: 'Cứ thêm gấp đôi số lượng Web Server đằng sau Load Balancer là hệ thống chắc chắn chịu tải gấp đôi.',
        truth:
          'Chỉ đúng khi Web Server là nút cổ chai! Nếu cả 10 Web Server cùng chọc vào **1 Database duy nhất** đang nghẽn 100% I/O đĩa, thêm lên 20 Web Server thậm chí còn làm Database sập nhanh hơn vì quá nhiều kết nối đồng thời!',
      },
    ],
    references: [
      { label: 'NGINX Docs — HTTP Load Balancing', url: 'https://docs.nginx.com/nginx/admin-guide/load-balancer/http-load-balancer/' },
      { label: 'AWS — Difference between ALB (L7) and NLB (L4)', url: 'https://aws.amazon.com/elasticloadbalancing/features/' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Lazada Flash Sale 12.12',
      tag: 'Cân bằng tải đa tầng',
      title: 'Hấp thụ cú sốc lưu lượng tăng gấp 50 lần đúng khoảnh khắc 00:00:00',
      story:
        'Trước giờ G Flash Sale, lưu lượng từ hàng triệu điện thoại đi qua tầng L4 Load Balancer (chạy BGP Anycast/LVS trên phần cứng tốc độ cao) phân phối xuống hàng trăm nút L7 (Nginx/Envoy), rồi mới đẩy vào cụm API đã được Auto-Scaling làm nóng sẵn (Pre-warming). Nhờ đó không một máy chủ đơn lẻ nào bị đánh gục bởi đợt sóng đầu tiên.',
      takeaway: 'Cân bằng tải ở quy mô lớn luôn là kiến trúc phân tầng: L4 chịu sóng thô → L7 định tuyến thông minh → Stateless App Pool.',
    },
  ],
  lab: {
    folderPath: 'labs/m7-02-load-balancer',
    summary: 'Trải nghiệm trực quan sự khác biệt giữa Round-Robin, Weighted, Least-Connections và kịch bản sập node ngay trong **Load Balancer Simulator** ở Tab ④, sau đó thử kiểm tra cấu hình `upstream` của Nginx.',
    tools: ['Load Balancer Simulator', 'Terminal', 'Nginx'],
    steps: [
      {
        title: 'Mô phỏng sập 1 server và đổi thuật toán trong Load Balancer Simulator',
        instruction: 'Mở Tab ④ (**Load Balancer Simulator**), bật chế độ bắn traffic liên tục, thử tắt 1 server để quan sát Health Check tự động chuyển tải sang các node khỏe mạnh.',
      },
      {
        title: 'Kiểm tra phân giải DNS nhiều IP (DNS Round-Robin) của một dịch vụ lớn',
        instruction: 'Chạy lệnh tra cứu DNS dưới đây nhiều lần để thấy một tên miền lớn thường trỏ tới nhiều IP Load Balancer cùng lúc.',
        command: 'nslookup cloudflare.com',
        expectedOutput: 'Addresses: 104.16.132.229, 104.16.133.229 (nhiều IP biên dự phòng)',
        tip: 'DNS Round-Robin chỉ là chia tải thô ở tầng DNS (không phản ứng tức thì trong 1 giây khi node chết do DNS bị cache TTL), nên luôn phải kết hợp với Load Balancer thật.',
      },
    ],
    reflectionQuestions: [
      'Vì sao thuật toán `Least-Connections` thường vượt trội hơn `Round-Robin` đối với các hệ thống có cả API nhanh (10 ms) lẫn API chậm (2.000 ms)?',
      'Khi thực hiện Rolling Update trên cụm 4 server, cần làm gì với Health Check để người dùng không bao giờ thấy lỗi `502 Bad Gateway`?',
    ],
  },
  quiz: [
    {
      id: 'm7-02-q1',
      kind: 'single',
      prompt: 'Thuật toán Load Balancing nào phù hợp nhất khi các request có thời gian xử lý rất chênh lệch nhau (lẫn lộn giữa tác vụ 10 ms và tác vụ 5 giây)?',
      options: [
        'Round-Robin thuần',
        'Least-Connections (ít kết nối đang mở nhất)',
        'Random thuần',
        'DNS Round-Robin',
      ],
      correctIndex: 1,
      explanation: '`Least-Connections` theo dõi số kết nối đang xử lý trên mỗi backend, tránh đẩy thêm việc vào máy đang kẹt các request kéo dài.',
    },
    {
      id: 'm7-02-q2',
      kind: 'single',
      prompt: 'Yêu cầu nào sau đây BẮT BUỘC phải dùng Load Balancer Tầng 7 (L7) thay vì Tầng 4 (L4)?',
      options: [
        'Chia đều các kết nối TCP tới cổng 443',
        'Chuyển `/api/orders` sang cụm Order Server và `/api/search` sang cụm Search Server dựa theo đường dẫn URL',
        'Cân bằng tải gói tin UDP cho game online',
        'Giữ độ trễ chuyển tiếp thấp nhất có thể mà không giải mã TLS',
      ],
      correctIndex: 1,
      explanation: 'L4 chỉ thấy IP và Cổng; chỉ có L7 mới giải mã HTTP để đọc được URL path, header hay cookie phục vụ định tuyến thông minh.',
    },
    {
      id: 'm7-02-q3',
      kind: 'incident',
      context: 'Một sàn bán vé nâng cấp từ 1 lên 4 server chạy sau Load Balancer dùng Round-Robin. Ngay sau khi mở bán, khách hàng phàn nàn rằng vừa đăng nhập thành công, bấm F5 là bị đá văng ra màn hình đăng nhập lại!',
      prompt: 'Nguyên nhân nào gây ra lỗi này và cách xử lý chuẩn kiến trúc nhất là gì?',
      options: [
        'Do Round-Robin làm hỏng mật khẩu',
        'Do Session đang lưu trên RAM cục bộ của từng server → cần chuyển Session ra Redis dùng chung (Stateless Backend)',
        'Do 4 server dùng khác chứng chỉ SSL',
        'Do thiếu cài đặt Health Check',
      ],
      correctIndex: 1,
      explanation: 'Khi Request 1 vào Server #1 (tạo session trên RAM #1), Request 2 bị LB đẩy sang Server #2 không có session đó → bị coi là chưa đăng nhập. Giải pháp chuẩn là tập trung Session vào Redis.',
    },
    {
      id: 'm7-02-q4',
      kind: 'single',
      prompt: 'Sự khác nhau giữa Active Health Check và Passive Health Check trên Load Balancer là gì?',
      options: [
        'Active kiểm tra định kỳ chủ động (VD: gửi GET /health mỗi 5s); Passive quan sát phản hồi lỗi từ chính traffic thật của khách để phát hiện node hỏng',
        'Active chỉ dùng cho L4, Passive chỉ dùng cho L7',
        'Passive tự động sửa code backend khi lỗi',
        'Active làm chậm gấp 10 lần nên không ai dùng',
      ],
      correctIndex: 0,
      explanation: 'Active chủ động ping kiểm tra theo chu kỳ kể cả khi chưa có khách; Passive phát hiện ngay khi traffic thật gặp liên tiếp các lỗi 5xx/timeout.',
    },
    {
      id: 'm7-02-q5',
      kind: 'single',
      prompt: 'Vì sao dùng thuật toán `IP Hash` có thể gây ra hiện tượng lệch tải nghiêm trọng (Hotspot) ở Việt Nam?',
      options: [
        'Vì IPv4 ở Việt Nam không băm được',
        'Vì rất nhiều người dùng mạng di động 4G (CGNAT) hoặc văn phòng lớn dùng chung 1 địa chỉ IP công cộng nên tất cả bị dồn vào cùng 1 server',
        'Vì IP Hash làm tăng gấp đôi kích thước gói tin',
        'Vì trình duyệt Chrome chặn IP Hash',
      ],
      correctIndex: 1,
      explanation: 'Hàng nghìn thiết bị sau cùng 1 NAT Gateway có cùng IP nguồn sẽ luôn ra cùng một kết quả hash và đánh sập đúng 1 server duy nhất.',
    },
  ],
  interview: [
    {
      question: 'Tại sao nhiều hệ thống lớn phải đặt L4 Load Balancer ở trước rồi mới tới cụm L7 Load Balancer (Nginx/Envoy)?',
      answer:
        'Vì một node L7 tốn nhiều CPU cho TLS Termination và phân tích HTTP nên bản thân nó cũng có giới hạn chịu tải. Cụm L4 (như AWS NLB hoặc IPVS + ECMP/Anycast) xử lý ở mức gói tin cực nhanh giúp chia tải ngang ra nhiều node L7, vừa tránh SPOF cho L7 vừa mở rộng băng thông lên hàng chục Gbps.',
    },
    {
      question: 'Nếu một hệ thống chạy `Health Check` thất bại trên TẤT CẢ các backend server cùng lúc, Load Balancer nên làm gì?',
      answer:
        'Các LB hiện đại có chế độ **Fail-Open (Panic Mode)** (ví dụ trong Envoy: nếu số host khỏe tụt dưới ngưỡng 50% hoặc về 0, LB bỏ qua trạng thái health và tiếp tục chia tải đều cho tất cả các node) — vì thà cố gắng phục vụ còn hơn tự chặn 100% traffic do 1 lỗi false-positive của health check!',
    },
  ],
  deliverable: {
    title: 'Viết cấu hình cụm Upstream Nginx chịu tải Flash Sale kèm Health Check & Connection Draining',
    brief: `Hệ thống có 3 backend server:
- \`10.0.1.10:3000\` (máy mạnh 16 vCPU)
- \`10.0.1.11:3000\` (máy vừa 8 vCPU)
- \`10.0.1.12:3000\` (máy vừa 8 vCPU)
Hãy viết block \`upstream app_cluster\` của Nginx sử dụng thuật toán phù hợp nhất cho tải nặng/nhẹ hỗn hợp, đặt trọng số đúng tỉ lệ cấu hình, cấu hình Passive Health Check (\`max_fails\`, \`fail_timeout\`) và nêu quy trình 3 bước tắt bảo trì máy \`10.0.1.11\` không làm rớt khách.`,
    rubric: [
      '35% Chọn đúng `least_conn;` và đặt trọng số `weight=2` cho máy 16 vCPU, `weight=1` cho hai máy 8 vCPU',
      '30% Cấu hình đúng `max_fails=3 fail_timeout=30s` (Passive Health Check) và `keepalive` tái sử dụng kết nối',
      '35% Trình bày đủ quy trình Graceful Shutdown / Connection Draining (đánh dấu `down`/trả 503 ở `/health`, chờ kết nối cũ xong, mới tắt tiến trình)',
    ],
    sampleSolution: `\`\`\`nginx
upstream app_cluster {
    least_conn;
    server 10.0.1.10:3000 weight=2 max_fails=3 fail_timeout=30s;
    server 10.0.1.11:3000 weight=1 max_fails=3 fail_timeout=30s;
    server 10.0.1.12:3000 weight=1 max_fails=3 fail_timeout=30s;
    keepalive 64;
}
\`\`\`
**Quy trình bảo trì Zero-Downtime cho \`10.0.1.11\`:**
1. Đánh dấu \`10.0.1.11\` là \`down\` trong Nginx rồi \`nginx -s reload\` (hoặc để endpoint \`/health\` của máy đó trả \`503\`) để LB ngừng gửi request mới.
2. Chờ toàn bộ request đang xử lý dở hoàn tất (Connection Draining, thường 15–30 giây) bằng cách bắt tín hiệu \`SIGTERM\` trong app.
3. Tắt/cập nhật server, kiểm tra \`/health\` trả \`200 OK\` rồi mới đưa lại vào cụm.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao chúng ta không dùng DNS Round-Robin thay luôn cho Load Balancer để tiết kiệm tiền thuê máy chủ LB?',
      expectedPoints: 'DNS Round-Robin có 3 điểm yếu chí mạng: (1) Không có Health Check theo thời gian thực — nếu 1 IP chết, khách vẫn gọi vào IP chết đó suốt thời gian TTL cache của ISP/trình duyệt; (2) Không theo dõi được số kết nối đang mở (dễ lệch tải); (3) Không hỗ trợ L7 routing hay TLS Termination.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Trong sự cố Flash Sale, nếu chỉ số CPU của 5 server vẫn thấp (30%) nhưng thời gian phản hồi P99 tăng vọt lên 10 giây, bạn kiểm tra yếu tố gì liên quan đến Load Balancer và Upstream?',
      expectedPoints: 'Kiểm tra ngay: (1) Giới hạn kết nối đồng thời (`worker_connections`, ephemeral ports hết 65.535 cổng vì thiếu `keepalive` giữa LB và Backend); (2) Hàng đợi chờ connection pool của Database phía sau bị nghẽn; (3) Hiện tượng lệch tải do Sticky Session.',
    },
  ],
};

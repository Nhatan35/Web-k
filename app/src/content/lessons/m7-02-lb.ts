import type { Lesson } from '../../types';

export const m7_02_lb: Lesson = {
  slug: 'm7-02-lb',
  module: 7,
  order: 2,
  code: '7.2',
  title: 'Load Balancer — cân bằng tải',
  subtitle: 'Chia đều hàng trăm nghìn request Flash Sale 11.11/12.12 bằng Round-Robin, Weighted, Least-Connections, IP Hash; phân biệt L4 vs L7 Load Balancer, Health Check và kiến trúc Stateless.',
  minutes: 24,
  level: 'intermediate',
  simulator: 'lb-sim',
  practicalGoal: {
    goal: 'Giúp bạn thiết kế cụm nhiều máy chủ chịu tải cao phía sau Load Balancer, chọn đúng thuật toán chia tải, cấu hình Health Check chuẩn không gây sập dây chuyền và deploy bản mới không làm rớt khách hàng.',
    applications: [
      {
        situation: 'Chuẩn bị hạ tầng cho đợt Flash Sale 11.11, mở bán vé concert hoặc ngày trả lương tăng tải 20×',
        howYouUseIt: 'Chuyển từ 1 máy chủ đơn lẻ sang cụm Scale-Out sau Load Balancer dùng `Least-Connections`, tách Session ra Redis chung để mọi node đều xử lý được mọi khách hàng.',
      },
      {
        situation: 'Triển khai code mới (Rolling Update / Canary Release) giữa giờ hành chính mà không gây downtime',
        howYouUseIt: 'Dùng Weighted routing chia 10% traffic thử bản mới và áp dụng **Connection Draining (Graceful Shutdown)** để chờ request cũ chạy xong trước khi tắt server cũ.',
      },
      {
        situation: 'Chẩn đoán sự cố lệch tải (1 máy CPU 100%, 3 máy còn lại 5%) hoặc khách đăng nhập xong bấm F5 bị văng ra',
        howYouUseIt: 'Phát hiện ngay bẫy **Sticky Session / IP Hash** trên mạng 4G CGNAT Việt Nam hoặc lỗi lưu Session trên RAM cục bộ thay vì Redis tập trung.',
      },
    ],
    usedBy: ['Backend Developer', 'DevOps / SRE', 'Cloud Architect', 'System Engineer'],
  },
  outcomes: [
    'Giải thích giới hạn của **Scale-Up** (mở rộng dọc) và lý do hệ thống lớn bắt buộc dùng **Scale-Out** (mở rộng ngang) + **Load Balancer**',
    'Lựa chọn đúng thuật toán cân bằng tải (**Round-Robin**, **Weighted**, **Least-Connections**, **IP Hash**) theo đặc thù tải thực tế',
    'Phân biệt sâu **L4 Load Balancer (TCP/UDP)** vs **L7 Load Balancer (HTTP/HTTPS)** và kiến trúc phân tầng L4 → L7',
    'Thiết kế **Active/Passive Health Check**, **Connection Draining** và **Stateless Backend** để tránh SPOF cũng như sập dây chuyền',
  ],
  nodes: [
    { id: 'users', kind: 'browser', label: 'Khách Flash Sale', sublabel: '100.000 req/giây', x: 120, y: 230 },
    { id: 'lb', kind: 'lb', label: 'Load Balancer', sublabel: 'L4 / L7 + Health Check', x: 390, y: 230 },
    { id: 's1', kind: 'server', label: 'App Server #1', sublabel: '16 vCPU · Healthy', x: 660, y: 100 },
    { id: 's2', kind: 'server', label: 'App Server #2', sublabel: '8 vCPU · Healthy', x: 660, y: 230 },
    { id: 's3', kind: 'server', label: 'App Server #3', sublabel: 'Bị sập (500/Timeout)', x: 660, y: 360 },
    { id: 'redis', kind: 'cache', label: 'Redis Session', sublabel: 'Stateless dùng chung', x: 865, y: 230 },
  ],
  edges: [
    { from: 'users', to: 'lb', label: 'HTTPS Flash Sale 11.11' },
    { from: 'lb', to: 's1', label: 'Chia tải #1' },
    { from: 'lb', to: 's2', label: 'Chia tải #2' },
    { from: 'lb', to: 's3', label: 'Health Check fail', dashed: true },
    { from: 's1', to: 'redis', label: 'Đọc/ghi Session', dashed: true },
    { from: 's2', to: 'redis', label: 'Đọc/ghi Session', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Nỗi đau 00:00 Flash Sale — 1 máy chủ duy nhất lập tức "cháy CPU"!',
      shortTitle: 'Quá tải 1 máy',
      phase: 'problem',
      body: 'Khi lưu lượng tăng đột biến, cách nghĩ đầu tiên là nâng cấp máy hiện tại mạnh hơn (**Scale-Up / Vertical Scaling**: thêm CPU, nâng RAM lên 256 GB). Nhưng phần cứng luôn có trần vật lý, giá tăng theo cấp số nhân, và tệ nhất: 1 máy duy nhất là điểm chết đơn (**Single Point of Failure — SPOF**), hỏng nguồn là cả sàn sập theo!',
      visibleNodes: ['users', 's1'],
      highlight: ['s1'],
      packets: [
        { from: 'users', to: 's1', type: 'request', label: '100.000 req/s ập tới!' },
        { from: 's1', to: 'users', type: 'error', label: '503 Service Unavailable' },
      ],
      metrics: { 'CPU Server #1': '100% (Treo cứng)', 'Độ sẵn sàng (HA)': '0% (SPOF)' },
    },
    {
      title: 'Bước 2: Scale-Out & đặt Load Balancer làm nhạc trưởng điều phối',
      shortTitle: 'Scale-Out',
      phase: 'setup',
      body: 'Thay vì mua 1 siêu máy tính, ta nhân bản thành cụm 3 (hoặc 300) máy chủ giống nhau (**Scale-Out / Horizontal Scaling**). Một **Load Balancer (LB)** đứng phía trước hứng toàn bộ lưu lượng vào 1 địa chỉ IP/tên miền chung, rồi chia đều công việc xuống các máy phía sau.',
      visibleNodes: ['users', 'lb', 's1', 's2', 's3'],
      highlight: ['lb'],
      packets: [
        { from: 'users', to: 'lb', type: 'request', label: 'Traffic vào 1 VIP duy nhất' },
        { from: 'lb', to: 's1', type: 'request', label: 'Req #1' },
        { from: 'lb', to: 's2', type: 'request', label: 'Req #2' },
        { from: 'lb', to: 's3', type: 'request', label: 'Req #3' },
      ],
      metrics: { 'Mở rộng ngang': 'Thêm máy gần như vô hạn', 'Tải mỗi máy': 'Giảm ngay xuống còn 1/3' },
    },
    {
      title: 'Bước 3: Round-Robin & Weighted — Chia xoay vòng hay chia theo sức máy?',
      shortTitle: 'Round-Robin',
      phase: 'solution',
      body: '**`Round-Robin`** chia đều tuần tự 1 → 2 → 3 → 1, rất đơn giản khi mọi server giống hệt nhau. Nhưng nếu Server #1 mạnh 16 vCPU còn Server #2 chỉ 8 vCPU, ta dùng **`Weighted Round-Robin`** (trọng số `2:1`) — đồng thời cực tiện cho **Canary Release** (đẩy 10% tải sang bản code mới để thử nghiệm an toàn).',
      visibleNodes: ['users', 'lb', 's1', 's2'],
      highlight: ['lb', 's1'],
      packets: [
        { from: 'lb', to: 's1', type: 'request', label: 'weight=2 (nhận 67% tải)' },
        { from: 'lb', to: 's2', type: 'request', label: 'weight=1 (nhận 33% tải)' },
      ],
      metrics: { 'Máy đồng đều': 'Round-Robin', 'Máy mạnh/yếu lệch': 'Weighted (tỉ lệ 2:1)' },
    },
    {
      title: 'Bước 4: Least-Connections — Tránh dồn việc vào máy đang kẹt tác vụ nặng',
      shortTitle: 'Least-Conn',
      phase: 'solution',
      body: 'Trong thực tế, có request chỉ mất **5 ms** (xem giá), nhưng có request mất **5.000 ms** (xuất hóa đơn PDF, thanh toán). `Round-Robin` không biết máy nào đang kẹt nên cứ đẩy thêm việc vào máy bận! **`Least-Connections`** thông minh hơn: luôn chọn máy đang có **ít kết nối mở nhất** để nhận request tiếp theo.',
      visibleNodes: ['users', 'lb', 's1', 's2'],
      highlight: ['lb', 's2'],
      packets: [
        { from: 'lb', to: 's1', type: 'event', label: 'Đang giữ 48 kết nối chậm' },
        { from: 'lb', to: 's2', type: 'request', label: 'Chỉ 6 kết nối → Giao ngay!' },
      ],
      metrics: { 'API nặng/nhẹ lẫn lộn': 'Least-Connections', 'WebSocket dài hạn': 'Least-Connections' },
      callouts: [
        {
          kind: 'key',
          text: 'Trên cụm có máy cấu hình khác nhau lẫn request nặng/nhẹ, bạn có thể kết hợp **`Weighted Least-Connections`** — thuật toán mặc định được ưa chuộng nhất ở môi trường Production!',
        },
      ],
    },
    {
      title: 'Bước 5: Health Check — Tự động cô lập Server #3 khi phần cứng đột ngột sập',
      shortTitle: 'Health Check',
      phase: 'solution',
      body: 'Cứ mỗi 5 giây, LB chủ động gọi `GET /health` (**Active Health Check**), hoặc quan sát lỗi 5xx/Timeout từ chính traffic thật (**Passive Health Check**). Khi Server #3 không trả `200 OK` 3 lần liên tiếp, LB tự động rút #3 khỏi vòng quay và dồn 100% khách sang #1 & #2 — người dùng không hề thấy gián đoạn!',
      visibleNodes: ['users', 'lb', 's1', 's2', 's3'],
      highlight: ['lb', 's3'],
      packets: [
        { from: 'lb', to: 's3', type: 'error', label: 'GET /health → Timeout 3 lần!' },
        { from: 'lb', to: 's1', type: 'request', label: 'Chuyển tải sang #1' },
        { from: 'lb', to: 's2', type: 'request', label: 'Chuyển tải sang #2' },
      ],
      metrics: { 'Server #3': 'Đánh dấu UNHEALTHY', 'Trải nghiệm khách': 'Không bị văng lỗi' },
      callouts: [
        {
          kind: 'good',
          text: 'Khi Server #3 được sửa xong và trả `200 OK` đủ 2–3 lần liên tiếp, LB tự động đưa nó quay lại phục vụ mà kỹ sư không cần bấm tay.',
        },
      ],
    },
    {
      title: 'Bước 6: L4 (TCP/UDP) vs L7 (HTTP/HTTPS) — Siêu tốc độ hay Thông minh nội dung?',
      shortTitle: 'L4 vs L7 LB',
      phase: 'solution',
      body: '**L4 Load Balancer** (như AWS NLB, IPVS) chỉ đọc IP và Cổng TCP/UDP, chuyển tiếp gói tin siêu tốc hàng triệu gói/giây nhưng mù nội dung HTTP. Ngược lại, **L7 Load Balancer** (AWS ALB, Nginx, Envoy) chấm dứt TLS, đọc được URL `/checkout`, Header, Cookie để chia tải cực linh hoạt theo nghiệp vụ.',
      visibleNodes: ['users', 'lb', 's1', 's2'],
      highlight: ['lb'],
      packets: [
        { from: 'users', to: 'lb', type: 'request', label: 'L7 đọc URL Path & Cookie' },
        { from: 'lb', to: 's1', type: 'request', label: '/checkout → Cụm Thanh toán' },
        { from: 'lb', to: 's2', type: 'request', label: '/search → Cụm Tìm kiếm' },
      ],
      metrics: { 'L4 (TCP/UDP)': 'Độ trễ < 1 ms, tải cực lớn', 'L7 (HTTP/gRPC)': 'Định tuyến theo URL/Header' },
      callouts: [
        {
          kind: 'changed',
          text: 'Hệ thống khổng lồ (Shopee, Google, AWS) không chọn 1 trong 2 mà **xếp tầng cả hai**: Cụm **L4** ngoài cùng hứng sóng triệu kết nối → đẩy vào cụm nhiều nút **L7** phía trong!',
        },
      ],
    },
    {
      title: 'Bước 7: Cạm bẫy Session cục bộ & thảm họa Sticky Session trên mạng 4G!',
      shortTitle: 'Bẫy Session',
      phase: 'problem',
      body: 'Nếu bạn lưu phiên đăng nhập trong RAM riêng của Server #1: Request 1 vào #1 đăng nhập xong, Request 2 LB chuyển sang #2 thì #2 không biết bạn là ai → **đá văng đăng nhập**! Nếu chữa cháy bằng **Sticky Session (`IP Hash`)**, hàng chục nghìn người dùng mạng 4G dùng chung 1 IP CGNAT của nhà mạng sẽ bị dồn hết vào **duy nhất 1 server** làm sập máy đó!',
      visibleNodes: ['users', 'lb', 's1', 's2'],
      highlight: ['s1', 's2'],
      packets: [
        { from: 'users', to: 'lb', type: 'request', label: '20.000 máy 4G chung 1 IP CGNAT' },
        { from: 'lb', to: 's1', type: 'error', label: 'IP Hash dồn 100% vào #1 → Sập!' },
      ],
      metrics: { 'Server #1': 'CPU 100% (Hotspot!)', 'Server #2': 'CPU 5% (Ngồi chơi)' },
      callouts: [
        {
          kind: 'myth',
          text: 'Lầm tưởng hay gặp: Nghĩ rằng bật Sticky Session là giải pháp vĩnh viễn cho ứng dụng có đăng nhập. Thực tế Sticky Session chỉ nên là biện pháp tạm thời cho hệ thống cũ không sửa được code!',
        },
      ],
    },
    {
      title: 'Bước 8: Giải pháp chuẩn — Stateless Backend (Redis) & Cụm LB dự phòng HA',
      shortTitle: 'Stateless App',
      phase: 'solution',
      body: 'Để LB chia tải tự do hoàn hảo, hãy chuyển toàn bộ Session đăng nhập ra **Redis Cluster dùng chung** (hoặc dùng JWT). Lúc này mọi App Server đều **Stateless** (không giữ trạng thái riêng) nên khách vào máy nào cũng hoạt động y hệt nhau! Đồng thời triển khai tối thiểu **2 nút LB (Active-Passive / BGP Anycast)** để chính LB không trở thành SPOF.',
      visibleNodes: ['users', 'lb', 's1', 's2', 'redis'],
      highlight: ['redis', 's1', 's2'],
      packets: [
        { from: 'lb', to: 's1', type: 'request', label: 'Req #1 → Server #1' },
        { from: 's1', to: 'redis', type: 'event', label: 'Lưu Session vào Redis chung' },
        { from: 'lb', to: 's2', type: 'request', label: 'Req #2 → Server #2' },
        { from: 's2', to: 'redis', type: 'response', label: 'Đọc đúng Session → 200 OK!' },
      ],
      metrics: { 'Kiến trúc App': '100% Stateless', 'Độ sẵn sàng LB': 'Active-Passive / Anycast' },
    },
    {
      title: 'Bước 9: Tổng kết — Bộ 4 trụ cột của hệ thống cân bằng tải chuẩn Production',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Một hệ thống chịu tải tốt luôn hội đủ 4 trụ cột: **(1) Thuật toán phù hợp** (`Least-Connections`/`Weighted`), **(2) Health Check thông minh + Connection Draining**, **(3) Backend Stateless dùng Redis chung**, và **(4) Bản thân tầng LB có dự phòng HA**. Hãy chuyển sang Tab ④ để tự tay mô phỏng sự cố ngay!',
      visibleNodes: ['users', 'lb', 's1', 's2', 'redis'],
      highlight: ['lb', 's1', 's2', 'redis'],
      packets: [
        { from: 'users', to: 'lb', type: 'request', label: 'Traffic ổn định 99.99%' },
        { from: 'lb', to: 's1', type: 'response', label: 'Healthy & Stateless' },
        { from: 'lb', to: 's2', type: 'response', label: 'Healthy & Stateless' },
      ],
      metrics: { 'Thực hành ngay': 'Load Balancer Simulator ở Tab ④' },
      callouts: [
        {
          kind: 'good',
          text: 'Mẹo thực chiến: Trong Tab ④ (**Load Balancer Simulator**), hãy thử tắt đột ngột 1 server giữa lúc traffic đang bắn liên tục để xem Health Check phản ứng tức thì thế nào!',
        },
      ],
    },
  ],
  theory: {
    intro:
      'Một máy chủ đơn lẻ đủ sức phục vụ vài trăm đến vài nghìn người dùng, nhưng khi bước vào sân chơi hàng trăm nghìn kết nối đồng thời (Flash Sale 11.11, mở bán vé concert, ngày chốt lương ngân hàng), **Load Balancer** là thành phần sống còn giúp hệ thống mở rộng ngang gần như vô hạn và tự chữa lành khi phần cứng hỏng bất ngờ.',
    beginnerAnalogy: {
      headline: 'Load Balancer giống hệt "nhân viên điều phối hàng chờ" ở khu thu ngân siêu thị ngày 29 Tết!',
      story:
        '- Nếu siêu thị chỉ có **1 quầy thu ngân duy nhất** (1 server), dù tuyển thu ngân bấm máy nhanh gấp 3 lần (**Scale-Up**) thì ngày Tết hàng người vẫn dài ra tận bãi giữ xe — và máy tính tiền đó hỏng một cái là cả siêu thị ngừng bán (**SPOF**)!\n- Giải pháp là mở **10 quầy thu ngân song song** (**Scale-Out**) và cử **1 anh nhân viên điều phối đứng đầu hàng** (**Load Balancer**):\n  - **Round-Robin**: Cứ lần lượt chỉ khách vào quầy 1, quầy 2, quầy 3 rồi quay lại quầy 1.\n  - **Weighted**: Quầy 2 có 2 nhân viên bấm cực nhanh (máy 16 vCPU) nên anh điều phối lượng khách vào đó gấp đôi quầy 5 (máy 8 vCPU).\n  - **Least-Connections**: Thấy quầy 1 đang có khách đẩy 3 xe hàng chất ngất mất 10 phút, anh chỉ ngay khách mới mua 1 chai nước sang quầy 4 đang trống!\n  - **Health Check**: Anh liên tục liếc các quầy; thấy quầy 3 hết giấy in hóa đơn, anh lập tức kéo dây rào chắn quầy 3 lại và hướng dòng khách sang các quầy khỏe.\n  - **Stateless + Redis**: Giỏ hàng và thẻ thành viên của khách được đồng bộ trên hệ thống máy tính trung tâm (Redis) nên khách qua bất kỳ quầy nào thanh toán cũng được, không bị bắt ép quay lại đúng quầy cũ (**Sticky Session**)!',
      mapping: [
        { realLife: 'Nhân viên điều phối đứng đầu khu thu ngân', techConcept: 'Load Balancer (HAProxy / AWS ALB / Nginx)', meaning: 'Nhận toàn bộ khách vào 1 cửa chung rồi chia hợp lý cho các server.' },
        { realLife: 'Chia vào quầy đang ít khách xếp hàng nhất', techConcept: 'Least-Connections', meaning: 'Tránh dồn thêm request vào máy đang kẹt các tác vụ xử lý lâu.' },
        { realLife: 'Kéo dây rào chắn quầy bị kẹt máy in hóa đơn', techConcept: 'Health Check (Active & Passive)', meaning: 'Tự động cô lập server hỏng để khách không gặp lỗi 500/Timeout.' },
        { realLife: 'Khách phải quay lại đúng quầy cũ vì quên gửi túi đồ ở đó', techConcept: 'Sticky Session (Session Affinity)', meaning: 'Gắn chặt 1 khách vào 1 server cố định — dễ gây lệch tải nghiêm trọng!' },
        { realLife: 'Hệ thống tích điểm trung tâm quầy nào cũng quét được', techConcept: 'Stateless Backend + Redis Cluster', meaning: 'Tách trạng thái khỏi RAM server để LB chia tải tự do 100%.' },
      ],
    },
    sections: [
      {
        heading: '1. Scale-Up (Mở rộng dọc) vs Scale-Out (Mở rộng ngang)',
        paragraphs: [
          'Khi hệ thống quá tải, chỉ có hai hướng mở rộng. **Scale-Up (Vertical Scaling)** là mua CPU nhanh hơn, lắp thêm RAM, gắn ổ NVMe lớn hơn cho cùng 1 máy chủ — ưu điểm là không phải sửa code, nhưng đụng trần phần cứng rất nhanh, chi phí tăng phi tuyến và bắt buộc tắt máy để nâng cấp (downtime).',
          '**Scale-Out (Horizontal Scaling)** là nhân bản thêm nhiều máy chủ phổ thông chạy song song đằng sau **Load Balancer**. Khi lượng khách tăng 10 lần trong 2 tiếng Flash Sale, Cloud Auto-Scaling tự động bật thêm 20 máy rồi tự tắt khi vãn khách để tiết kiệm tiền; quan trọng nhất là hỏng 1–2 máy hệ thống vẫn chạy bình thường (**High Availability**).',
        ],
      },
      {
        heading: '2. So sánh 4 thuật toán cân bằng tải kinh điển',
        paragraphs: [
          'Chọn sai thuật toán cân bằng tải là nguyên nhân hàng đầu khiến nửa cụm máy chủ "đỏ lòm" CPU 100% trong khi nửa còn lại chỉ chạy 10%. Bảng dưới đây giúp bạn chọn chính xác cho từng bài toán:',
        ],
        table: {
          headers: ['Thuật toán', 'Cách hoạt động', 'Khi nào nên dùng?', 'Nhược điểm cần lưu ý'],
          rows: [
            ['**Round-Robin**', 'Chia lần lượt 1 → 2 → 3 → 1', 'Các server cùng cấu hình, thời gian xử lý mọi request tương đương nhau', 'Không nhận biết được máy nào đang bận kẹt tác vụ chậm'],
            ['**Weighted Round-Robin**', 'Chia theo tỉ lệ trọng số (VD: 3:2:1)', 'Cụm có máy cấu hình lệch nhau, hoặc triển khai **Canary Release** (90% bản cũ / 10% bản mới)', 'Vẫn không theo dõi số kết nối thực tế đang mở'],
            ['**Least-Connections**', 'Gửi tới server có ít kết nối đang mở nhất', 'API có độ trễ biến thiên mạnh (5 ms lẫn 5.000 ms), WebSocket, upload/streaming dài', 'LB cần duy trì bộ đếm kết nối theo thời gian thực'],
            ['**IP Hash / Consistent Hash**', 'Băm địa chỉ IP hoặc User ID → ánh xạ cố định vào 1 server', 'Cần tận dụng bộ nhớ đệm cục bộ (In-memory cache) theo user hoặc ứng dụng cũ chưa tách được Session', 'Gây **Hotspot** sập 1 node khi hàng nghìn người dùng mạng 4G CGNAT/văn phòng chung 1 IP!'],
          ],
        },
      },
      {
        heading: '3. Load Balancer Tầng 4 (L4) vs Tầng 7 (L7) và Kiến trúc phân tầng',
        paragraphs: [
          'Dựa trên mô hình mạng OSI, Load Balancer được chia thành hai thế hệ lớn: **Tầng 4 (Transport Layer — TCP/UDP)** và **Tầng 7 (Application Layer — HTTP/HTTPS/gRPC)**. Các hệ thống chịu tải hàng triệu kết nối như Shopee, Netflix hay Cloudflare thường đặt **L4 ngoài cùng** để chia tải thô siêu tốc xuống một cụm nhiều nút **L7 bên trong** để định tuyến thông minh.',
        ],
        table: {
          headers: ['Đặc điểm', 'L4 Load Balancer (TCP / UDP)', 'L7 Load Balancer (HTTP / HTTPS / gRPC)'],
          rows: [
            ['Dữ liệu đọc được', 'Chỉ đọc IP nguồn/đích và số Cổng (Port)', 'Đọc trọn vẹn URL Path, Host, HTTP Header, Cookie, Method'],
            ['Xử lý TLS & TCP', 'Chuyển tiếp gói tin trực tiếp (NAT / Direct Server Return), không cần giải mã TLS', 'Chấm dứt kết nối TCP & TLS của Client, mở kết nối mới tới Backend'],
            ['Hiệu năng / Độ trễ', 'Cực nhanh: hàng triệu gói/giây, độ trễ dưới 1 ms', 'Tốn CPU hơn do giải mã TLS & parse HTTP, nhưng vẫn đạt hàng trăm nghìn RPS'],
            ['Ứng dụng tiêu biểu', 'Cân bằng tải Database, Redis, Game UDP, MQTT, hoặc đứng trước cụm L7', 'Chia route (`/api`, `/img`), A/B Testing theo Cookie, WAF, nén Gzip, gRPC multiplexing'],
            ['Công cụ đại diện', 'AWS NLB, Linux IPVS (LVS), HAProxy (TCP mode), Maglev', 'AWS ALB, Nginx, Envoy, Traefik, HAProxy (HTTP mode)'],
          ],
        },
      },
      {
        heading: '4. Health Check (Active vs Passive) & Connection Draining không mất đơn hàng',
        paragraphs: [
          'Cơ chế **Health Check** là trái tim tạo nên tính sẵn sàng cao (High Availability). **Active Health Check** là LB chủ động gửi request định kỳ (ví dụ `GET /health` mỗi 5 giây) để kiểm tra ngay cả khi chưa có khách. **Passive Health Check** là LB theo dõi ngay trên traffic thật của khách: nếu 1 server liên tiếp trả lỗi kết nối hoặc `502/503/504` quá `max_fails` lần trong `fail_timeout` giây, LB lập tức tạm cô lập nó.',
          'Một kỹ thuật bắt buộc đi kèm khi triển khai bản mới là **Connection Draining (Graceful Shutdown)**: tuyệt đối không dừng tiến trình đột ngột (`kill -9`)! Thay vào đó, ta báo LB đánh dấu node sắp tắt (ngừng gửi request mới), chờ các request đang chạy dở (như khách đang bấm thanh toán) hoàn tất trong 15–30 giây rồi mới tắt app và cập nhật bản mới.',
        ],
        bullets: [
          '**Liveness Probe**: Chỉ kiểm tra tiến trình còn sống hay bị deadlock (trả `200 OK` cực nhẹ, không chạm DB).',
          '**Readiness Probe**: Kiểm tra máy đã khởi động xong cache, sẵn sàng nhận traffic chưa — nếu chưa sẵn sàng thì trả `503` để LB tạm rút ra mà không giết tiến trình.',
          '**Fail-Open (Panic Mode)**: Trong Envoy/LB hiện đại, nếu hơn 50% hoặc 100% số node cùng fail Health Check, LB tự bỏ qua cờ unhealthy và vẫn chia đều tải — tránh thảm họa "tự giết 100% hệ thống" vì lỗi false-positive của Health Check!',
        ],
      },
      {
        heading: '5. Cấu hình Load Balancer chuẩn Production với Nginx `upstream`',
        paragraphs: [
          'Dưới đây là cấu hình cân bằng tải thực tế trong Nginx kết hợp `least_conn`, trọng số theo cấu hình máy, Passive Health Check (`max_fails`/`fail_timeout`), `keepalive` giữ kết nối tới backend và cơ chế `proxy_next_upstream` tự động thử sang máy khỏe khác nếu máy đầu từ chối kết nối:',
        ],
        code: {
          language: 'nginx',
          caption: '/etc/nginx/conf.d/flashsale-lb.conf',
          content: `upstream flashsale_pool {
    least_conn;  # Ưu tiên máy đang ít kết nối mở nhất (tốt cho tải nặng/nhẹ lẫn lộn)

    # Máy #1 mạnh 16 vCPU → nhận tỉ lệ gấp đôi; Passive Health Check: lỗi 3 lần → nghỉ 30s
    server 10.0.1.10:3000 weight=2 max_fails=3 fail_timeout=30s;
    server 10.0.1.11:3000 weight=1 max_fails=3 fail_timeout=30s;
    server 10.0.1.12:3000 weight=1 max_fails=3 fail_timeout=30s;

    # Giữ sẵn 64 kết nối TCP mở tới cụm Backend để tránh cạn cổng tạm khi tải cao
    keepalive 64;
}

server {
    listen 443 ssl http2;
    server_name shop.vn;

    location /api/ {
        proxy_pass http://flashsale_pool;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host       $host;
        proxy_set_header X-Real-IP  $remote_addr;

        # Chỉ tự retry sang server khác với lỗi mạng/timeout (CHÚ Ý: mặc định chỉ retry GET/HEAD an toàn!)
        proxy_next_upstream error timeout http_502 http_503;
        proxy_next_upstream_tries 2;
    }
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa Sticky Session (`IP Hash`) đụng mạng 4G CGNAT tại Việt Nam',
        scenario: 'Hệ thống bật `ip_hash` để giữ phiên đăng nhập trên RAM từng server. Đúng 12 giờ trưa, 25.000 người dùng mạng di động 4G Viettel/VNPT hoặc một tòa nhà văn phòng cùng đi ra Internet qua chung 1 địa chỉ IP CGNAT.',
        impact: 'Hàm băm IP đẩy toàn bộ 25.000 người vào DUY NHẤT Server #1 khiến #1 cháy CPU và sập trong vài giây, trong khi #2, #3, #4 ngồi chơi với CPU chỉ 5%!',
        mitigation: 'Loại bỏ hoàn toàn Sticky Session bằng cách đưa Session ra **Redis Cluster dùng chung** (Stateless Backend) và chuyển LB sang `Least-Connections`.',
      },
      {
        title: 'Bẫy Health Check "Sống giả" (quá nông) vs "Sập dây chuyền" (quá sâu)',
        scenario: 'Nếu `/health` chỉ trả cứng `200 OK` (quá nông), một server đã hỏng kết nối nội bộ vẫn bị LB bơm tải vào gây lỗi. Ngược lại, nếu `/health` thực hiện query nặng vào Database chung mỗi 2 giây (quá sâu), chỉ cần DB lag nhẹ 3 giây là TẤT CẢ 10 server đồng loạt trả `500` cho `/health`!',
        impact: 'Trường hợp quá sâu cực kỳ nguy hiểm: LB tưởng cả 10 server đều chết và đồng loạt rút sạch khỏi cụm → biến một cú lag nhỏ thành sự cố **sập toàn bộ hệ thống (Cascading Outage)**!',
        mitigation: 'Tách riêng **Liveness** (nhẹ, không đụng DB) và **Readiness**; kiểm tra trạng thái pool nội bộ với timeout ngắn và bật cơ chế **Fail-Open (Panic Mode)** trên LB.',
      },
      {
        title: 'Cắt ngang giao dịch thanh toán vì quên Connection Draining khi deploy',
        scenario: 'Đội kỹ thuật chạy script `systemctl restart app` lần lượt trên từng server để cập nhật code mới vào giữa ngày.',
        impact: 'Các request thanh toán đang xử lý dở (đang chờ ngân hàng phản hồi ở giây thứ 2) bị ngắt kết nối đột ngột trả `502 Bad Gateway` cho khách hàng, thậm chí gây lệch trạng thái trừ tiền!',
        mitigation: 'Áp dụng **Graceful Shutdown + Connection Draining**: đánh dấu server ngừng nhận request mới (trả `503` ở `/readiness` hoặc đánh dấu `down`), bắt tín hiệu `SIGTERM` chờ hết kết nối đang chạy (tối đa 30s) rồi mới thoát tiến trình.',
      },
      {
        title: 'Tự động retry (`proxy_next_upstream`) trên phương thức `POST` không idempotent',
        scenario: 'Kỹ sư bật cờ `non_idempotent` trong `proxy_next_upstream` của Nginx để tự động chuyển request `POST /api/pay` sang Server #2 khi Server #1 bị timeout.',
        impact: 'Thực tế Server #1 đã trừ tiền khách xong nhưng phản hồi hơi chậm quá timeout → Nginx gửi lại lần 2 sang Server #2 khiến khách bị **trừ tiền 2 lần**!',
        mitigation: 'Chỉ cho phép LB tự retry với các phương thức an toàn (`GET`, `HEAD`, `OPTIONS`) hoặc bắt buộc có **Idempotency-Key** chống xử lý trùng ở phía Backend.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Làm sao để chính Load Balancer không trở thành điểm chết duy nhất (SPOF)?',
        junior: 'Cài 1 máy chủ Nginx đứng trước 5 máy chủ Backend rồi yên tâm báo cáo hệ thống đã đạt High Availability!',
        senior: 'Triển khai tối thiểu cặp **LB dự phòng Active-Passive (dùng Keepalived/VRRP chia sẻ Virtual IP)** hoặc **Active-Active kết hợp BGP Anycast / Cloud Managed LB đa vùng (Multi-AZ)**.',
      },
      {
        topic: 'Xử lý phiên đăng nhập khi mở rộng từ 1 lên 5 máy chủ',
        junior: 'Lưu Session vào biến RAM (`express-session` mặc định) rồi bật `ip_hash` trên Nginx để chữa cháy.',
        senior: 'Thiết kế **Stateless Backend** ngay từ ngày đầu: lưu Session tập trung vào **Redis** (hoặc dùng JWT ngắn hạn), giúp Auto-Scaling thêm/bớt server bất cứ lúc nào mà không ảnh hưởng người dùng.',
      },
      {
        topic: 'Quy trình cập nhật phiên bản mới cho cụm server đang chạy',
        junior: 'SSH vào từng máy gõ `pm2 restart all` hoặc tắt máy đột ngột làm khách đang thao tác gặp lỗi `502`.',
        senior: 'Thực hiện **Rolling Update / Blue-Green Deployment** có **Connection Draining**: rút node khỏi LB, chờ request cũ hoàn tất, nâng cấp, chờ `/health` xanh ổn định rồi mới đưa lại vào cụm.',
      },
      {
        topic: 'Khi hệ thống chậm dần dưới tải cao',
        junior: 'Tăng gấp đôi số lượng Web Server đằng sau Load Balancer với hy vọng tốc độ tăng gấp đôi.',
        senior: 'Đo đạc tìm đúng nút cổ chai trước: nếu cả 10 Web Server đang cùng nghẽn ở **1 Database duy nhất**, tăng lên 20 Web Server chỉ làm nổ Connection Pool và đánh sập Database nhanh hơn!',
      },
    ],
    myths: [
      {
        myth: 'Cứ nhân đôi số lượng Web Server đằng sau Load Balancer là hệ thống chắc chắn chịu tải gấp đôi.',
        truth:
          'Chỉ đúng khi Web Server là nút cổ chai! Nếu toàn bộ cụm Web Server cùng chọc vào **1 Database đơn lẻ** đang nghẽn 100% I/O hoặc hết kết nối, thêm gấp đôi Web Server thậm chí còn làm Database sập nhanh hơn!',
      },
      {
        myth: 'Dùng **DNS Round-Robin** (gắn 3 bản ghi A cho 1 tên miền) là thay thế hoàn toàn được Load Balancer mà không tốn tiền.',
        truth:
          'DNS Round-Robin có 3 điểm yếu chí mạng: (1) Không có Health Check tức thời — nếu 1 máy chết, khách vẫn tiếp tục gọi vào IP chết đó suốt thời gian TTL cache của ISP/trình duyệt; (2) Không biết máy nào đang bận hay rảnh; (3) Không hỗ trợ L7 Routing hay TLS Termination.',
      },
      {
        myth: 'Endpoint `/health` càng kiểm tra sâu tất cả các dịch vụ bên ngoài (DB, cổng thanh toán, Email) thì càng an toàn.',
        truth:
          'Ngược lại! Nếu `/health` phụ thuộc vào một dịch vụ ngoài hơi chập chờn (ví dụ máy chủ gửi Email chậm), toàn bộ 10 Web Server sẽ đồng loạt fail Health Check và bị LB rút sạch khỏi mạng, gây sập toàn bộ website dù tính năng mua hàng vẫn hoàn toàn ổn!',
      },
      {
        myth: 'Thuật toán `IP Hash` luôn chia đều khách hàng tới tất cả các server vì mỗi người có 1 IP riêng.',
        truth:
          'Tại Việt Nam, phần lớn người dùng mạng di động 4G/5G và các công ty lớn đi qua **CGNAT / NAT Gateway**, nghĩa là hàng nghìn người dùng chung đúng 1 IP công cộng — khiến `IP Hash` tạo ra những "điểm nóng" đánh sập 1 server duy nhất.',
      },
    ],
    references: [
      { label: 'NGINX Docs — HTTP Load Balancing & Health Checks', url: 'https://docs.nginx.com/nginx/admin-guide/load-balancer/http-load-balancer/' },
      { label: 'AWS — Elastic Load Balancing: ALB (L7) vs NLB (L4)', url: 'https://aws.amazon.com/elasticloadbalancing/features/' },
      { label: 'HAProxy Documentation — Load Balancing Algorithms', url: 'https://www.haproxy.com/documentation/haproxy-configuration-manual/latest/' },
      { label: 'Envoy Proxy Docs — Load Balancing & Panic Threshold', url: 'https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/panic_threshold' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Lazada Flash Sale 11.11 & 12.12',
      tag: 'Cân bằng tải đa tầng L4 → L7',
      title: 'Hấp thụ cú sốc lưu lượng tăng gấp 50 lần đúng khoảnh khắc 00:00:00',
      story:
        'Trước giờ G Flash Sale, hàng triệu chiếc điện thoại đồng loạt bấm nút săn mã giảm giá. Lưu lượng đi qua tầng **L4 Load Balancer** (chạy BGP Anycast + Linux IPVS trên phần cứng tốc độ cao) để chia sóng thô ra hàng trăm nút **L7 Load Balancer** (Nginx/Envoy), rồi mới đẩy xuống cụm API đã được **Pre-warming** (mở rộng sẵn trước giờ G vì Auto-Scaling truyền thống phản ứng chậm vài phút). Nhờ đó không một nút đơn lẻ nào bị đánh gục bởi đợt sóng giây đầu tiên.',
      takeaway: 'Ở quy mô triệu người dùng, cân bằng tải luôn là kiến trúc phân tầng: L4 chịu sóng thô → L7 định tuyến nghiệp vụ → Cụm Stateless App đã làm nóng sẵn.',
    },
    {
      app: 'Sự cố bán vé sự kiện tại Việt Nam',
      tag: 'Bẫy IP Hash & 4G CGNAT',
      title: '3 máy chủ ngồi chơi 5% CPU trong khi 1 máy chủ bốc khói 100% lúc mở bán vé',
      story:
        'Một nền tảng bán vé âm nhạc triển khai cụm 4 máy chủ phía sau Nginx và bật `ip_hash` để giữ giỏ hàng tạm trong bộ nhớ máy chủ. Đến giờ mở bán, phần lớn khán giả trẻ dùng mạng 4G của cùng nhà mạng di động đi qua một cụm IP CGNAT hạn chế. Hàng chục nghìn yêu cầu băm ra đúng 1 server khiến server đó sập liên tục, còn 3 server kia gần như nhàn rỗi. Chỉ sau khi tách giỏ hàng sang Redis và đổi về `least_conn`, cả 4 máy mới chia tải đều 45% CPU.',
      takeaway: 'Luôn thiết kế ứng dụng Stateless để Load Balancer tự do phân phối bằng `Least-Connections` thay vì lệ thuộc vào địa chỉ IP của khách.',
    },
    {
      app: 'Netflix / Hệ thống Microservices triển khai liên tục',
      tag: 'Zero-Downtime & Panic Mode',
      title: 'Cập nhật phần mềm hàng nghìn lần mỗi ngày mà người xem phim không bao giờ bị văng',
      story:
        'Để hàng trăm đội kỹ sư đẩy code mới liên tục mà không làm gián đoạn hàng triệu người đang xem phim, cụm Load Balancer (Zuul/Envoy) luôn áp dụng chặt **Connection Draining** khi rút instance cũ, kết hợp cơ chế **Panic Mode**: nếu đột nhiên quá nhiều backend báo lỗi Health Check cùng lúc do sự cố đo đạc, LB sẽ tự động chuyển sang Fail-Open phân phối đều thay vì ngắt toàn bộ dịch vụ.',
      takeaway: 'Health Check thông minh phải biết cách rút máy hỏng đúng lúc, xả kết nối êm ái khi deploy và tránh tự sát tập thể khi gặp lỗi hàng loạt.',
    },
  ],
  lab: {
    folderPath: 'labs/m7-02-load-balancer',
    summary: 'Trải nghiệm trực quan thuật toán Round-Robin, Weighted, Least-Connections và kịch bản sập node ngay trong **Load Balancer Simulator** ở Tab ④, sau đó thực hành tra cứu nhiều IP cân bằng tải thật trên Windows PowerShell và chạy thử cụm Lab `labs/m7-02-load-balancer`.',
    tools: ['Load Balancer Simulator', 'Windows PowerShell', 'curl.exe', 'Docker Compose'],
    steps: [
      {
        title: 'Bước 1: Mô phỏng sập server & đổi thuật toán ngay trong Load Balancer Simulator',
        instruction: 'Mở Tab ④ (**Load Balancer Simulator**), bật luồng bắn request liên tục, chuyển qua lại giữa `Round-Robin` và `Least-Connections`, rồi thử nhấn tắt 1 máy chủ để quan sát Health Check tự động dồn tải sang các máy còn sống.',
      },
      {
        title: 'Bước 2: Kiểm tra phân giải DNS nhiều IP (DNS Round-Robin) bằng `nslookup`',
        instruction: 'Chạy `nslookup cloudflare.com` trên Windows PowerShell để thấy một tên miền lớn luôn công bố nhiều IP biên song song để dự phòng.',
        command: 'nslookup cloudflare.com',
        expectedOutput: 'Name:    cloudflare.com\nAddresses:  104.16.132.229\n          104.16.133.229',
        tip: 'Nhớ rằng DNS nhiều IP chỉ là bước phân phối thô ban đầu; bản thân mỗi IP Anycast đó phía sau lại là cả cụm L4 + L7 Load Balancer thực thụ!',
      },
      {
        title: 'Bước 3: Tra cứu bản ghi A & TTL bằng lệnh chuẩn PowerShell `Resolve-DnsName`',
        instruction: 'Dùng lệnh `Resolve-DnsName` trên Windows để xem rõ danh sách IP và giá trị TTL (thời gian bị cache) — lý do vì sao DNS không thể phản ứng nhanh trong 5 giây như Active Health Check của Load Balancer.',
        command: 'Resolve-DnsName shopee.vn -Type A',
        expectedOutput: 'Name         Type   TTL   Section    IPAddress\n----         ----   ---   -------    ---------\nshopee.vn    A      60    Answer     143.92.x.x',
        tip: 'Ngay cả khi TTL thấp là 60 giây, nếu 1 IP chết thì khách vẫn có nguy cơ gọi vào IP chết suốt 60 giây nếu chỉ trông chờ vào DNS thay vì Load Balancer.',
      },
      {
        title: 'Bước 4: Đo tốc độ & quan sát IP biên tiếp nhận request bằng `curl.exe`',
        instruction: 'Dùng `curl.exe` với cờ định dạng `-w` để in ra mã HTTP, tổng thời gian phản hồi và địa chỉ IP Load Balancer biên vừa phục vụ bạn.',
        command: 'curl.exe -s -o NUL -w "HTTP:%{http_code} Total:%{time_total}s RemoteIP:%{remote_ip}\n" https://www.cloudflare.com',
        expectedOutput: 'HTTP:200 Total:0.085s RemoteIP:104.16.132.229',
      },
      {
        title: 'Bước 5: Bắn 6 request liên tiếp vào cụm Lab `labs/m7-02-load-balancer` (sau khi chạy `docker compose up`)',
        instruction: 'Nếu bạn đang mở cụm Lab gồm Nginx + 3 Node.js Backend tại cổng `8080`, chạy vòng lặp PowerShell dưới đây để tận mắt thấy từng request được chia đều lần lượt sang `app-1`, `app-2`, `app-3`!',
        command: '1..6 | ForEach-Object { curl.exe -s http://localhost:8080 }',
        expectedOutput: 'Handled by: app-1 (uptime OK)\nHandled by: app-2 (uptime OK)\nHandled by: app-3 (uptime OK)\nHandled by: app-1 (uptime OK)\nHandled by: app-2 (uptime OK)\nHandled by: app-3 (uptime OK)',
        tip: 'Thử chạy `docker stop app-2` rồi lặp lại lệnh trên: bạn sẽ thấy Nginx tự động bỏ qua `app-2` và chia sạch 100% sang `app-1` và `app-3`!',
      },
    ],
    reflectionQuestions: [
      'Vì sao thuật toán `Least-Connections` thường vượt trội hơn `Round-Robin` khi hệ thống vừa có API đọc cache 5 ms, vừa có API truy vấn phức tạp 3.000 ms?',
      'Khi thực hiện Rolling Update trên cụm 4 server đang có hàng nghìn khách thanh toán, thứ tự 3 bước của Connection Draining là gì để không ai thấy lỗi `502`?',
      'Điều gì xảy ra nếu bạn bật `IP Hash` cho một ứng dụng có 70% người dùng truy cập bằng mạng 4G di động tại Việt Nam?',
      'Vì sao một Health Check "quá sâu" (truy vấn nặng vào Database) đôi khi lại nguy hiểm hơn cả Health Check đơn giản?',
    ],
  },
  quiz: [
    {
      id: 'm7-02-q1',
      kind: 'single',
      prompt: 'Thuật toán Load Balancing nào phù hợp nhất khi các request có thời gian xử lý rất chênh lệch nhau (lẫn lộn giữa tác vụ 10 ms và tác vụ kéo dài 5 giây)?',
      options: [
        'Weighted Round-Robin vì cơ chế gán trọng số tĩnh tự động điều chỉnh tải theo tốc độ xử lý thực tế',
        'IP Hash để đảm bảo các request nặng của cùng một khách hàng luôn gom gọn vào một máy chủ',
        'Least-Connections để ưu tiên đẩy request sang máy đang giữ ít kết nối mở nhất',
        'DNS Round-Robin ở tầng tên miền để phân tán đều ngay từ bước phân giải IP ban đầu',
      ],
      correctIndex: 2,
      explanation: '`Least-Connections` theo dõi số kết nối đang bận trên từng backend, tránh đẩy thêm request mới vào máy đang bị nghẽn bởi các tác vụ nặng.',
    },
    {
      id: 'm7-02-q2',
      kind: 'single',
      prompt: 'Yêu cầu nào sau đây BẮT BUỘC phải sử dụng **Load Balancer Tầng 7 (L7)** thay vì Tầng 4 (L4)?',
      options: [
        'Phân phối hàng triệu kết nối TCP cổng `443` với độ trễ cực thấp mà không giải mã nội dung gói tin TLS',
        'Định tuyến `/api/orders` sang cụm Order và `/api/search` sang cụm Search theo URL Path',
        'Cân bằng tải gói tin UDP cho hệ thống gọi thoại WebRTC và máy chủ game nhiều người chơi đồng thời',
        'Chuyển tiếp trực tiếp lưu lượng qua BGP Anycast dựa trên địa chỉ IP nguồn và số hiệu cổng',
      ],
      correctIndex: 1,
      explanation: 'L4 chỉ thấy IP và Port ở tầng Transport; chỉ có L7 mới giải mã HTTP để đọc được URL path, Header và Cookie phục vụ định tuyến thông minh.',
    },
    {
      id: 'm7-02-q3',
      kind: 'incident',
      context: 'Một sàn bán vé nâng cấp từ 1 lên 4 máy chủ chạy phía sau Load Balancer dùng thuật toán Round-Robin. Ngay khi mở bán, hàng nghìn khách hàng phàn nàn rằng vừa đăng nhập thành công, bấm F5 tải lại trang là bị đá văng ra màn hình đăng nhập lại!',
      prompt: 'Nguyên nhân gốc rễ nào gây ra sự cố này và cách xử lý chuẩn kiến trúc nhất là gì?',
      options: [
        'Round-Robin làm thay đổi địa chỉ IP nguồn giữa các request → cần bật `X-Forwarded-For` trên Nginx',
        '4 máy chủ dùng khác cặp khóa TLS khi bắt tay HTTPS → cần đồng bộ chung một chứng chỉ SSL nội bộ',
        'Active Health Check chạy quá thường xuyên làm reset bộ nhớ phiên → cần tăng chu kỳ kiểm tra',
        'Session đang lưu trên RAM cục bộ từng máy chủ → cần tách Session ra Redis dùng chung',
      ],
      correctIndex: 3,
      explanation: 'Khi Request 1 vào Server #1 (tạo session trên RAM #1), Request 2 bị LB đẩy sang Server #2 không hề có session đó → coi như chưa đăng nhập. Đưa Session ra Redis chung là giải pháp chuẩn nhất.',
    },
    {
      id: 'm7-02-q4',
      kind: 'single',
      prompt: 'Sự khác nhau cốt lõi giữa **Active Health Check** và **Passive Health Check** trên Load Balancer là gì?',
      options: [
        'Active định kỳ chủ động gọi kiểm tra `/health`; Passive dựa vào lỗi 5xx/Timeout từ traffic thật để phát hiện node hỏng',
        'Active chỉ hoạt động ở tầng L4 để kiểm tra mở cổng TCP; Passive hoạt động ở tầng L7 để phân tích toàn bộ nội dung JSON trả về',
        'Active dùng để đánh dấu và rút node lỗi khỏi cụm LB; Passive chỉ ghi log cảnh báo mà không tự động ngắt lưu lượng tới node',
        'Active tự động khởi động lại tiến trình backend khi thấy lỗi; Passive chỉ tạm dừng nhận kết nối mới trong vài giây',
      ],
      correctIndex: 0,
      explanation: 'Active kiểm tra chủ động theo chu kỳ kể cả khi chưa có khách; Passive phát hiện nhanh ngay khi lưu lượng thật gặp liên tiếp lỗi kết nối hoặc 5xx.',
    },
    {
      id: 'm7-02-q5',
      kind: 'single',
      prompt: 'Vì sao thuật toán `IP Hash` (Sticky Session theo IP) rất dễ gây ra hiện tượng lệch tải nghiêm trọng (Hotspot) tại Việt Nam?',
      options: [
        'Hàm băm IPv4 không phân bổ đều khi số lượng máy chủ phía sau là số chẵn nên luôn ưu tiên dồn tải vào server đầu',
        'Khách dùng mạng di động 4G đổi IP liên tục sau mỗi vài giây khiến Load Balancer phải tính lại bảng băm liên tục',
        'Nhiều người dùng 4G CGNAT hoặc văn phòng dùng chung 1 IP công cộng nên bị băm dồn vào cùng 1 server',
        'Thuật toán IP Hash tắt tính năng tái sử dụng kết nối `keepalive` nên tạo lượng socket `TIME_WAIT` gấp đôi',
      ],
      correctIndex: 2,
      explanation: 'Mọi thiết bị đứng sau cùng 1 NAT Gateway có cùng IP nguồn sẽ luôn cho cùng 1 kết quả hash và đánh sập đúng 1 server duy nhất trong cụm.',
    },
    {
      id: 'm7-02-q6',
      kind: 'incident',
      context: 'Một kỹ sư viết endpoint `/health` thực hiện câu lệnh `SELECT COUNT(*) FROM orders` vào Database chung mỗi 2 giây. Một buổi trưa Database hơi chậm mất 4 giây (vượt timeout 2 giây của Health Check), lập tức toàn bộ 8 Web Server đồng loạt bị Load Balancer gạch tên và website trả `503` sập hoàn toàn!',
      prompt: 'Bài học kiến trúc quan trọng nhất từ sự cố sập dây chuyền (Cascading Outage) này là gì?',
      options: [
        'Tăng `proxy_read_timeout` của `/health` lên 30 giây và rút ngắn chu kỳ kiểm tra xuống 500 ms để phát hiện node chết nhanh hơn',
        'Giữ `/health` (Liveness) siêu nhẹ không query nặng vào DB chung, kết hợp cơ chế Fail-Open (Panic Mode) trên LB',
        'Chuyển sang dùng DNS Round-Robin với TTL 60 giây để tránh tình trạng Load Balancer tự rút toàn bộ máy chủ khỏi cụm',
        'Thêm kết nối đọc tới các dịch vụ bên ngoài như Email và Payment vào `/health` để đánh giá sức khỏe toàn diện hơn',
      ],
      correctIndex: 1,
      explanation: 'Deep Health Check phụ thuộc vào tài nguyên chung (DB) rất dễ gây hiệu ứng domino làm LB rút sạch toàn bộ node khỏe mạnh chỉ vì 1 cú lag thoáng qua của DB.',
    },
  ],
  interview: [
    {
      question: 'Tại sao nhiều hệ thống quy mô lớn phải đặt L4 Load Balancer ở lớp ngoài cùng rồi mới chuyển tiếp vào cụm nhiều nút L7 Load Balancer (Nginx/Envoy)?',
      answer:
        'Vì L7 Load Balancer phải làm TLS Termination và phân tích từng HTTP header nên tốn nhiều CPU — một nút L7 đơn lẻ vẫn có giới hạn chịu tải và là SPOF. Đặt tầng **L4 (AWS NLB, IPVS + ECMP/Anycast)** siêu nhanh ở ngoài cùng giúp chia đều hàng triệu kết nối TCP ngang qua nhiều nút L7 song song, vừa mở rộng băng thông hàng chục Gbps vừa loại bỏ SPOF cho tầng L7.',
    },
    {
      question: 'Nếu cơ chế Health Check báo TẤT CẢ các backend server đều thất bại cùng lúc, Load Balancer thông minh nên xử lý thế nào?',
      answer:
        'Các Load Balancer hiện đại (như Envoy, HAProxy) có cơ chế **Fail-Open / Panic Mode**: khi tỉ lệ máy chủ khỏe tụt xuống dưới ngưỡng an toàn (thường < 50% hoặc 0%), LB sẽ **bỏ qua trạng thái unhealthy** và tiếp tục chia tải đều cho toàn bộ cụm — vì thà cố gắng phục vụ những yêu cầu còn hoạt động còn hơn tự chặn 100% traffic do 1 lỗi cấu hình hoặc false-positive của Health Check.',
    },
    {
      question: 'Mô tả quy trình Graceful Shutdown & Connection Draining khi bạn deploy phiên bản code mới trên cụm 4 server để đạt Zero-Downtime?',
      answer:
        'Gồm 4 bước chặt chẽ: (1) Báo LB rút Server #1 khỏi vòng quay (trả `503` ở endpoint `/readiness` hoặc đánh dấu `down` rồi reload) để ngừng nhận request mới; (2) App bắt tín hiệu `SIGTERM` và chờ toàn bộ các request đang xử lý dở hoàn tất (**Connection Draining**, thường 15–30s); (3) Tắt tiến trình cũ, khởi chạy bản code mới và kiểm tra `/health` trả `200 OK`; (4) Đưa Server #1 trở lại cụm rồi lặp lại tuần tự cho các server còn lại.',
    },
  ],
  deliverable: {
    title: 'Thiết kế cụm Upstream Nginx chịu tải Flash Sale kèm Health Check, Keepalive & Quy trình Zero-Downtime',
    brief: `Hệ thống thương mại điện tử của bạn có 3 backend server trong mạng VPC nội bộ:
- \`10.0.1.10:3000\` (máy cấu hình mạnh 16 vCPU)
- \`10.0.1.11:3000\` (máy cấu hình vừa 8 vCPU)
- \`10.0.1.12:3000\` (máy cấu hình vừa 8 vCPU)

Hãy hoàn thành 2 yêu cầu:
1) Viết block \`upstream flashsale_cluster\` và \`location /api/\` của Nginx dùng thuật toán tối ưu nhất cho tải nặng/nhẹ hỗn hợp, đặt trọng số đúng tỉ lệ phần cứng, cấu hình Passive Health Check (\`max_fails\`, \`fail_timeout\`) và tái sử dụng kết nối \`keepalive\`.
2) Nêu quy trình 3 bước bảo trì nâng cấp máy \`10.0.1.11\` không làm rớt khách đang thanh toán (**Connection Draining**) và giải thích vì sao hệ thống cần lưu Session ở Redis thay vì RAM cục bộ.`,
    rubric: [
      '30% Chọn đúng `least_conn;` và đặt trọng số `weight=2` cho `10.0.1.10` (16 vCPU), `weight=1` cho 2 máy 8 vCPU',
      '25% Cấu hình đúng Passive Health Check (`max_fails=3 fail_timeout=30s`) và `keepalive 64` kèm `proxy_http_version 1.1` + `Connection ""`',
      '25% Trình bày đủ 3 bước Connection Draining / Graceful Shutdown (rút node khỏi LB, chờ request đang chạy xong qua `SIGTERM`, nâng cấp & verify `/health` trước khi đưa lại cụm)',
      '20% Giải thích chính xác lý do dùng Redis chung (Stateless Backend) để tránh mất đăng nhập và tránh bẫy Hotspot `IP Hash`',
    ],
    sampleSolution: `\`\`\`nginx
upstream flashsale_cluster {
    least_conn;
    server 10.0.1.10:3000 weight=2 max_fails=3 fail_timeout=30s;
    server 10.0.1.11:3000 weight=1 max_fails=3 fail_timeout=30s;
    server 10.0.1.12:3000 weight=1 max_fails=3 fail_timeout=30s;
    keepalive 64;
}

server {
    listen 443 ssl http2;
    server_name shop.vn;

    location /api/ {
        proxy_pass http://flashsale_cluster;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host       $host;
        proxy_set_header X-Real-IP  $remote_addr;
    }
}
\`\`\`

**Quy trình bảo trì Zero-Downtime cho \`10.0.1.11\` (Connection Draining):**
1. Đánh dấu \`10.0.1.11\` là \`down\` trong Nginx rồi chạy \`nginx -s reload\` (hoặc để \`/readiness\` của máy đó trả \`503\`) để Load Balancer lập tức ngừng gửi request mới tới máy này.
2. App bắt tín hiệu \`SIGTERM\`, ngừng nhận kết nối mới và chờ toàn bộ các request đang thanh toán dở hoàn tất an toàn (thường 15–30 giây) rồi mới thoát tiến trình.
3. Nâng cấp code mới, kiểm tra \`/health\` trả \`200 OK\` ổn định rồi mới bỏ cờ \`down\` đưa máy quay lại cụm.

**Tại sao bắt buộc dùng Redis cho Session (Stateless):**
Vì \`least_conn\` chia mỗi request tiếp theo sang bất kỳ server nào rảnh nhất; lưu Session tập trung ở Redis đảm bảo 3 server đọc cùng 1 trạng thái đăng nhập mà không phải dùng \`ip_hash\` (tránh thảm họa dồn tải Hotspot qua 4G CGNAT).`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao chúng ta không dùng DNS Round-Robin (trỏ 1 domain vào 4 IP server) thay luôn cho Load Balancer để tiết kiệm chi phí thuê hạ tầng?',
      expectedPoints: 'DNS Round-Robin có 3 nhược điểm chí mạng: (1) Không có Health Check theo thời gian thực — khi 1 máy chết, khách vẫn tiếp tục gọi vào IP chết suốt thời gian TTL cache của ISP/trình duyệt; (2) Không biết tải hiện thời hay số kết nối mở trên từng máy (dễ lệch tải); (3) Không hỗ trợ L7 routing theo URL, TLS Termination tập trung hay Connection Draining.',
    },
    {
      role: 'Security Lead',
      question: 'Trong kiến trúc đặt L7 Load Balancer (AWS ALB / Nginx) trước cụm 5 App Server, làm sao bạn đảm bảo kẻ tấn công không thể đánh thẳng vào 1 trong 5 App Server hay lợi dụng `proxy_next_upstream` để nhân bản giao dịch thanh toán?',
      expectedPoints: '(1) Khóa mạng: đặt toàn bộ 5 App Server trong **Private Subnet**, Security Group chỉ cho phép nhận kết nối từ Security Group của Load Balancer (cấm tuyệt đối Internet công cộng). (2) Chống lặp giao dịch: không bật tự động retry của LB cho các request `POST` thay đổi dữ liệu (hoặc bắt buộc có `Idempotency-Key` ở backend).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Giữa cao điểm Flash Sale, CPU của cả 5 App Server chỉ ở mức 30% nhưng thời gian phản hồi P99 tăng vọt lên 10 giây và xuất hiện lỗi `502`. Bạn kiểm tra những gì liên quan đến Load Balancer và cụm Upstream?',
      expectedPoints: 'Kiểm tra theo 4 mũi nhọn: (1) Cạn kiệt cổng tạm (ephemeral ports) hoặc giới hạn `worker_connections` giữa LB và Backend vì thiếu `keepalive`; (2) Nút cổ chai nằm ở **Database Connection Pool** phía sau chứ không phải CPU Web Server; (3) Lệch tải do vô tình bật Sticky Session / IP Hash; (4) Hàng đợi backlog socket (`somaxconn`) trên hệ điều hành bị đầy.',
    },
  ],
};

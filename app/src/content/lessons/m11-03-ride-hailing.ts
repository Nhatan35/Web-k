import type { Lesson } from '../../types';

export const m11_03_ride_hailing: Lesson = {
  slug: 'm11-03-ride-hailing',
  module: 11,
  order: 3,
  code: '11.3',
  title: 'Case Study: Gọi xe thời gian thực (kiểu Grab)',
  subtitle: 'Giải mã kiến trúc định vị & ghép xe tốc độ cao: tài xế bắn GPS mỗi 3–5 giây, chỉ mục không gian Geohash / Redis GEO, Matching + Distributed Lock chống 2 khách đặt cùng 1 xe, và đẩy vị trí xe trực tiếp lên bản đồ.',
  minutes: 20,
  level: 'advanced',
  outcomes: [
    'Ước lượng được lưu lượng ghi GPS khổng lồ của hàng trăm nghìn tài xế (Write-heavy) và giải thích vì sao phải dùng **Redis GEO** (in-memory) thay vì cập nhật thẳng vào SQL DB',
    'Hiểu nguyên lý chỉ mục không gian **Geohash / H3** biến tọa độ 2 chiều `(lat, lng)` thành chuỗi 1 chiều để tìm tài xế trong bán kính 2 km chỉ mất < 5ms',
    'Thiết kế thuật toán **Dispatch Matching + Distributed Lock** (Redis `SET NX EX` / trạng thái nguyên tử) để KHÔNG BAO GIỜ gán cùng 1 tài xế cho 2 khách hàng trong cùng 1 giây',
    'Hiểu cách đẩy tọa độ xe đang đến về màn hình khách mượt mà bằng **WebSocket / SSE** kết hợp tối ưu pin trên điện thoại tài xế',
  ],
  nodes: [
    { id: 'driver', kind: 'phone', label: 'App Tài xế (500k xe)', sublabel: 'Gửi GPS mỗi 4 giây', x: 120, y: 120 },
    { id: 'rider', kind: 'phone', label: 'App Khách đặt xe', sublabel: 'Đặt chuyến tại Q.1', x: 120, y: 345 },
    { id: 'loc', kind: 'server', label: 'Location Service', sublabel: 'Nhận ~125k GPS/s', x: 420, y: 120 },
    { id: 'geo', kind: 'cache', label: 'Redis GEO + Lock', sublabel: 'GEOSEARCH & Lock tài xế', x: 750, y: 120 },
    { id: 'match', kind: 'server', label: 'Dispatch / Matching', sublabel: 'Ghép xe + tính ETA', x: 420, y: 345 },
    { id: 'tripdb', kind: 'db', label: 'Trip Database', sublabel: 'Lưu lịch sử chuyến đi', x: 750, y: 345 },
  ],
  edges: [
    { from: 'driver', to: 'loc', label: 'GPS (lat, lng) / 4s' },
    { from: 'loc', to: 'geo', label: 'GEOADD drivers' },
    { from: 'rider', to: 'match', label: 'POST /book & WSS Track' },
    { from: 'match', to: 'geo', label: 'GEOSEARCH + SET NX Lock' },
    { from: 'match', to: 'tripdb', label: 'Lưu chuyến (MATCHED)' },
    { from: 'match', to: 'driver', label: 'Đẩy cuốc xe (Offer 15s)', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Bài toán Ghi cực nặng — 500.000 tài xế gửi tọa độ GPS mỗi 4 giây!',
      shortTitle: '125k GPS/giây',
      phase: 'problem',
      body: '500.000 tài xế đang bật app gửi `(lat, lng)` mỗi 4 giây → **125.000 lượt ghi/giây**! Nếu chạy `UPDATE drivers SET lat=..., lng=...` thẳng vào PostgreSQL/MySQL và tìm xe bằng công thức khoảng cách trên toàn bảng, Database sẽ bốc khói ngay lập tức!',
      visibleNodes: ['driver', 'loc', 'geo'],
      highlight: ['driver', 'loc'],
      packets: [
        { from: 'driver', to: 'loc', type: 'request', label: '125.000 gói GPS/giây!' },
        { from: 'loc', to: 'geo', type: 'event', label: 'GEOADD drivers:hcm lng lat d_102' },
      ],
      metrics: { 'Tốc độ ghi GPS': '≈ 125.000 write/s', 'Lưu vị trí nóng': 'Redis GEO (RAM)' },
    },
    {
      title: 'Bước 2: Chỉ mục không gian Geohash / Redis GEO — Tìm xe gần nhất trong < 5ms!',
      shortTitle: 'Geohash / GEO',
      phase: 'solution',
      body: '**Redis GEO** mã hóa tọa độ 2D `(lat, lng)` thành 1 số nguyên 52-bit **Geohash** lưu trong Sorted Set (ZSET). Nhờ 2 điểm gần nhau có chung tiền tố Geohash, khi khách tại Quận 1 bấm đặt xe, lệnh `GEOSEARCH ... BYRADIUS 2 km` lọc ra top 10 tài xế gần nhất chỉ trong **< 5 mili-giây**!',
      visibleNodes: ['rider', 'match', 'geo'],
      highlight: ['geo', 'match'],
      packets: [
        { from: 'rider', to: 'match', type: 'request', label: 'POST /rides (10.776, 106.700)' },
        { from: 'match', to: 'geo', type: 'request', label: 'GEOSEARCH BYRADIUS 2 km COUNT 10' },
        { from: 'geo', to: 'match', type: 'response', label: 'Trả 10 tài xế gần nhất (3ms!)' },
      ],
      metrics: { 'Thời gian tìm xe': '≈ 3ms', 'Cấu trúc dữ liệu': 'Geohash trên Sorted Set' },
    },
    {
      title: 'Bước 3: Xếp hạng theo thời gian di chuyển thật (ETA) thay vì đường chim bay!',
      shortTitle: 'Xếp hạng ETA',
      phase: 'solution',
      body: 'Tài xế A cách bạn 300m theo đường chim bay nhưng nằm **bên kia sông Sài Gòn** (đi vòng cầu hết 12 phút), còn tài xế B cách 600m nhưng đi thẳng chỉ mất **2 phút**! Dispatch Service gọi Routing Engine (OSRM / bản đồ) tính **ETA đường thật** rồi mới chọn tài xế B đầu tiên!',
      visibleNodes: ['rider', 'match', 'geo'],
      highlight: ['match'],
      packets: [
        { from: 'match', to: 'geo', type: 'event', label: 'Lọc 10 xe → Tính ETA đường thật' },
        { from: 'match', to: 'driver', type: 'request', label: 'Chọn Tài xế B (ETA 2 phút)!' },
      ],
      metrics: { 'Đường chim bay': 'Chỉ để lọc thô 10 xe', 'Quyết định ghép': 'ETA thực tế + rating' },
    },
    {
      title: 'Bước 4: Distributed Lock chống 2 khách đặt trúng CÙNG 1 tài xế trong cùng 1 giây!',
      shortTitle: 'Khóa chống đúp',
      phase: 'solution',
      body: 'Giờ tan tầm trời mưa, khách An và khách Bình cùng đứng ở tòa nhà Bitexco bấm đặt xe cùng 1 mili-giây! Trước khi bắn cuốc xe (Offer 15s) cho Tài xế B, Dispatch phải giành khóa nguyên tử trên Redis: **`SET lock:driver:B trip_991 NX EX 20`**. Chỉ đúng 1 chuyến thắng khóa — khách kia tự động chuyển sang mời Tài xế C!',
      visibleNodes: ['rider', 'match', 'geo', 'driver', 'tripdb'],
      highlight: ['geo', 'driver', 'tripdb'],
      packets: [
        { from: 'match', to: 'geo', type: 'request', label: 'SET lock:driver:B trip_991 NX EX 20 → OK!' },
        { from: 'match', to: 'driver', type: 'event', label: 'Gửi Offer chuyến #991 (đếm ngược 15s)' },
        { from: 'driver', to: 'match', type: 'response', label: 'Tài xế B bấm NHẬN CHUYẾN!' },
        { from: 'match', to: 'tripdb', type: 'event', label: 'INSERT trip #991 (MATCHED)' },
      ],
      metrics: { 'Chống đặt trùng': 'Redis SET NX EX', 'Tài xế từ chối/hết 15s': 'Nhả khóa → mời xe tiếp!' },
    },
    {
      title: 'Bước 5: Theo dõi xe chạy trực tiếp trên bản đồ khách bằng WebSocket / SSE',
      shortTitle: 'Live Tracking',
      phase: 'solution',
      body: 'Sau khi ghép thành công, cứ mỗi 3–4 giây khi Tài xế B gửi tọa độ mới lên `Location Service`, tọa độ đó được đẩy qua kênh Pub/Sub của chuyến `#991` và stream trực tiếp về bản đồ của khách qua **WebSocket / SSE** (kèm nội suy chuyển động mượt 60fps trên App)!',
      visibleNodes: ['driver', 'loc', 'match', 'rider'],
      highlight: ['driver', 'rider'],
      packets: [
        { from: 'driver', to: 'loc', type: 'request', label: 'GPS mới (cách khách 400m)' },
        { from: 'loc', to: 'match', type: 'event', label: 'Pub/Sub trip:991' },
        { from: 'match', to: 'rider', type: 'response', label: 'WSS/SSE: Xe máy đang rẽ đường Lê Lợi!' },
      ],
      metrics: { 'Tần suất đẩy': '3–4 giây/lần', 'Vẽ mượt 60fps': 'Client-side interpolation' },
    },
    {
      title: 'Tóm tắt: Tách biệt Tầng vị trí nóng (RAM) & Tầng chuyến đi bền vững (ACID DB)',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Bí quyết của Grab/Uber: vị trí GPS thay đổi liên tục sau 4 giây (mất 1 điểm không sao) → lưu trên **Redis GEO** siêu tốc; còn thông tin chuyến đi, giá cước, thanh toán (tuyệt đối không được mất) → lưu trong **Trip DB (ACID)** kèm khóa chống ghép trùng!',
      visibleNodes: ['driver', 'rider', 'loc', 'geo', 'match', 'tripdb'],
      highlight: ['geo', 'match', 'tripdb'],
      packets: [
        { from: 'driver', to: 'geo', type: 'event', label: 'Vị trí nóng (RAM)' },
        { from: 'match', to: 'tripdb', type: 'response', label: 'Chuyến đi & Tiền (ACID DB)' },
      ],
      metrics: { 'Phân vùng địa lý': 'Shard theo Thành phố (HN / HCM / ĐN)' },
    },
  ],
  theory: {
    intro:
      'Ứng dụng gọi xe thời gian thực là bài toán giao thoa cực kỳ thú vị giữa **hệ thống ghi tần suất cực cao (High-Frequency Location Ingestion)**, **truy vấn không gian (Geospatial Indexing)** và **điều phối đồng thời (Distributed Locking)**.',
    beginnerAnalogy: {
      headline: 'Geohash & Distributed Lock giống hệt "Bản đồ chia ô bàn cờ + Cắm cờ giữ chỗ" ở tổng đài taxi!',
      story:
        '- Thay vì mỗi lần có khách gọi lại phải đo thước từ vị trí khách tới tất cả 500.000 xe trên khắp Việt Nam, tổng đài chia bản đồ thành các **ô vuông có mã số (`Geohash`)** — ví dụ Quận 1 là ô `w3gv`, Quận 3 là `w3gu`. Khách đứng ở ô `w3gv` thì tổng đài **chỉ liếc nhìn đúng ô `w3gv` và 8 ô hàng xóm** là tìm ra ngay 10 xe gần nhất trong chớp mắt!\n- Còn **Distributed Lock** giống như việc 2 tổng đài viên cùng nhìn thấy anh Tài xế Hùng đang rảnh: ai nhanh tay **đặt tấm thẻ "Đang mời cuốc #991" lên tên anh Hùng** trước thì người đó được gọi bộ đàm cho anh Hùng trong 15 giây — tổng đài viên kia thấy có thẻ rồi lập tức chuyển sang mời anh Tài xế Dũng, tuyệt đối không để 1 tài xế nhận 2 khách cùng lúc!',
      mapping: [
        { realLife: 'Chia bản đồ thành các ô có mã số ngắn', techConcept: 'Geohash / Uber H3 (Hexagon)', meaning: 'Đánh chỉ mục không gian để truy vấn lân cận siêu nhanh O(log N).' },
        { realLife: 'Tấm bảng từ tính cập nhật vị trí xe liên tục', techConcept: 'Redis GEO (In-memory Sorted Set)', meaning: 'Chịu được hàng trăm nghìn lượt cập nhật GPS/giây với độ trễ < 2ms.' },
        { realLife: 'Đặt thẻ giữ chỗ 15 giây trên tên tài xế', techConcept: 'Distributed Lock (`SET key val NX EX 20`)', meaning: 'Đảm bảo loại trừ lẫn nhau (mutual exclusion) chống ghép trùng 2 khách vào 1 xe.' },
        { realLife: 'Chuyến đi hoàn tất được ghi vào sổ cái bền vững', techConcept: 'Trip DB (PostgreSQL / Spanner)', meaning: 'Lưu bền vững trạng thái chuyến, cước phí, lộ trình để tính tiền và khiếu nại.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 3 kỹ thuật Chỉ mục Không gian (Geospatial Indexing)',
        paragraphs: [
          'Tùy quy mô và tính năng (như tính giá tăng giờ cao điểm Surge Pricing theo vùng), các hãng gọi xe chọn 1 trong 3 cấu trúc sau:',
        ],
        table: {
          headers: ['Kỹ thuật', 'Hình dạng ô lưới', 'Ưu điểm', 'Nhược điểm / Lưu ý'],
          rows: [
            ['**Geohash / Redis GEO**', 'Hình chữ nhật lồng nhau', 'Có sẵn trong Redis (`GEOADD`, `GEOSEARCH`), triển khai siêu nhanh, dưới 5ms.', '**Edge Case ranh giới**: 2 điểm sát nhau nhưng nằm 2 bên vạch chia ô có thể khác tiền tố → luôn phải tìm ở **ô trung tâm + 8 ô xung quanh** (Redis tự làm sẵn!).'],
            ['**Uber H3**', 'Lưới **Lục giác (Hexagon)**', 'Mọi ô hàng xóm đều cách tâm 1 khoảng bằng nhau (6 láng giềng đều tăm tắp) → cực kỳ chuẩn cho **Surge Pricing (nhân giá giờ cao điểm)** và dự báo cung-cầu!', 'Cần thư viện riêng (h3-js / h3-go), không có sẵn trong lệnh Redis cơ bản.'],
            ['**QuadTree**', 'Cây 4 nhánh tự chia nhỏ theo mật độ', 'Vùng trung tâm đông xe tự chia ô siêu nhỏ, vùng ngoại ô thưa xe giữ ô lớn → cân bằng tốt.', 'Cập nhật vị trí di chuyển liên tục phức tạp hơn Redis GEO vì phải cân bằng lại nhánh cây.'],
          ],
        },
      },
      {
        heading: 'Luồng Redis GEO + Khóa chống đặt trùng trong thực tế',
        paragraphs: [
          'Chỉ với vài lệnh Redis kết hợp đúng cách, bạn giải quyết gọn cả 3 bài toán: cập nhật GPS, tìm xe bán kính 2 km và khóa chống trùng:',
        ],
        code: {
          language: 'text',
          caption: 'Các lệnh Redis thực tế cho Location Ingestion, Search & Matching Lock',
          content: `# 1. Tài xế d_102 gửi tọa độ mới tại TP.HCM (mỗi 4 giây):
GEOADD drivers:hcm 106.7009 10.7769 "d_102"
SETEX  driver:alive:d_102 30 "1"   # TTL 30s — nếu tài xế tắt máy đột ngột thì biết đã offline!

# 2. Khách đặt xe tại (106.7010, 10.7770) → tìm 10 tài xế gần nhất trong 2 km:
GEOSEARCH drivers:hcm FROMLONLAT 106.7010 10.7770 BYRADIUS 2 km ASC COUNT 10 WITHDIST

# 3. Giành khóa độc quyền 20 giây cho Tài xế d_102 trước khi gửi cuốc xe #991:
SET lock:driver:d_102 "trip_991" NX EX 20
# -> Trả về OK: chỉ đúng chuyến #991 được mời tài xế d_102!
# -> Trả về nil: tài xế đang bận xem cuốc khác → chuyển ngay sang tài xế kế tiếp!`,
        },
      },
    ],
    edgeCases: [
      {
        title: '"Tài xế ma" (Ghost Drivers) vẫn hiện trên bản đồ dù đã tắt 4G hoặc hết pin!',
        scenario: 'Redis `GEOADD` lưu tất cả tài xế trong 1 Sorted Set `drivers:hcm`, nhưng Redis KHÔNG hỗ trợ đặt TTL riêng cho từng phần tử bên trong Sorted Set!',
        impact: 'Tài xế tắt điện thoại về nhà ngủ từ 10 giờ đêm, nhưng tọa độ cũ của họ vẫn nằm mãi trong `drivers:hcm` → khách đặt xe cứ bị hệ thống mời nhầm vào "xe ma" làm tăng thời gian chờ!',
        mitigation: 'Lưu kèm 1 khóa phụ `SETEX driver:alive:{id} 30 "1"` (hoặc lưu timestamp cập nhật gần nhất) để **lọc bỏ** tài xế quá 30s chưa gửi GPS, và chạy job nền định kỳ `ZREM` dọn tài xế hết hạn khỏi `drivers:hcm`!',
      },
      {
        title: 'Hao pin và đốt 4G trên điện thoại tài xế khi đứng im chờ khách',
        scenario: 'App tài xế cứ đều đặn 1 giây/lần mở kết nối HTTP mới bắn GPS lên server kể cả khi xe đang đỗ uống trà đá 30 phút không nhúc nhích!',
        impact: 'Pin điện thoại tụt cực nhanh, máy nóng ran và lãng phí 90% tài nguyên server cho những tọa độ trùng hệt nhau!',
        mitigation: '**Adaptive Sampling (Lấy mẫu thích ứng)**: khi đang chở khách/đang di chuyển nhanh gửi mỗi 3–4 giây; khi xe đứng yên (`distance < 15m`) giảm xuống 15–30 giây/lần (chỉ gửi Heartbeat nhẹ); gộp gửi qua kết nối TCP/WebSocket/QUIC giữ sẵn thay vì mở TLS mới mỗi lần!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phân vùng dữ liệu (Sharding) cho hệ thống gọi xe toàn quốc / Đông Nam Á',
        junior: 'Nhét toàn bộ hàng triệu tài xế từ Hà Nội, TP.HCM, Bangkok, Singapore vào chung 1 instance Redis duy nhất → nghẽn đơn luồng CPU và tốn mạng xuyên quốc gia.',
        senior: 'Phân mảnh tự nhiên theo **Khu vực địa lý / Thành phố (`drivers:hcm`, `drivers:hn`, `drivers:sg`)**! Khách ở Hà Nội không bao giờ cần tìm tài xế ở TP.HCM → bài toán mở rộng quy mô (horizontal scaling) gần như tuyến tính và cô lập lỗi theo từng thành phố!',
      },
    ],
    myths: [
      {
        myth: 'Nên ghép khách với tài xế có khoảng cách đường chim bay ngắn nhất là tối ưu nhất.',
        truth: 'Ghép tham lam theo từng cặp (Greedy nearest) không tối ưu bằng **Batch Matching theo cửa sổ 2–3 giây** kết hợp **ETA đường thật**! Ví dụ gom 5 khách và 5 xe trong 2 giây rồi tối ưu tổng thời gian chờ (bài toán ghép cặp hai phía — Bipartite Matching) giúp giảm trung bình 15–25% thời gian chờ cho cả thành phố!',
      },
    ],
    references: [
      { label: 'Uber Engineering — H3: Uber\'s Hexagonal Hierarchical Spatial Index', url: 'https://www.uber.com/blog/h3/' },
      { label: 'Redis Documentation — Geospatial Indexes (GEOADD / GEOSEARCH)', url: 'https://redis.io/docs/latest/develop/data-types/geospatial/' },
    ],
  },
  realWorld: [
    {
      app: 'Grab / Uber / Be tại Việt Nam',
      tag: 'Batch Matching & H3 Surge',
      title: 'Tại sao lúc 17h30 trời mưa ở Hà Nội & TP.HCM, app mất 3–5 giây "Đang tìm tài xế" rồi mới khớp?',
      story:
        'Thay vì ghép ngay lập tức từng yêu cầu rời rạc, Grab/Uber gom các yêu cầu đặt xe trong cùng khu vực (lưới lục giác H3) vào một **cửa sổ ngắn vài giây (Batch Matching)** để giải bài toán tối ưu tổng ETA toàn cục — tránh việc xe A bị gán cho khách 1 (mất 6 phút) trong khi xe A chỉ cách khách 2 đúng 1 phút! Đồng thời, tỷ lệ cung/cầu trên từng ô lục giác H3 được dùng để tính hệ số nhân giá (Surge Pricing) theo thời gian thực để thu hút thêm tài xế chạy về vùng thiếu xe.',
      takeaway: 'Đôi khi chờ thêm 2 giây để tối ưu ghép cặp toàn cục lại giúp khách nhận xe nhanh hơn nhiều phút!',
    },
  ],
  lab: {
    summary: 'Thực hành tính khoảng cách cầu (Haversine) giữa tọa độ khách và các tài xế, đồng thời mô phỏng cơ chế **Distributed Lock (`NX`)** ngăn 2 khách đặt trùng 1 tài xế bằng Node.js.',
    tools: ['Terminal', 'Node.js'],
    steps: [
      {
        title: 'Mô phỏng bài toán 2 khách tranh nhau 1 tài xế (Có vs Không có Lock)',
        instruction: 'Chạy đoạn script Node.js sau để thấy cơ chế khóa nguyên tử đảm bảo chỉ đúng 1 chuyến thắng khóa.',
        command: 'node -e "const locks=new Map();const acquire=(driver,trip)=>{if(locks.has(driver))return false;locks.set(driver,trip);return true;};console.log(\'Khach An (trip_1) dat d_102:\',acquire(\'d_102\',\'trip_1\'));console.log(\'Khach Binh (trip_2) dat d_102:\',acquire(\'d_102\',\'trip_2\'));"',
        expectedOutput: 'Khach An (trip_1) dat d_102: true | Khach Binh (trip_2) dat d_102: false (Bình tự động mời tài xế kế tiếp!).',
      },
      {
        title: 'Tính nhẩm tải ghi GPS của thành phố 200.000 tài xế',
        instruction: 'Chạy phép tính QPS ghi GPS và băng thông mạng khi mỗi gói GPS nặng 120 bytes gửi mỗi 4 giây.',
        command: 'node -e "const drivers=200000, interval=4, bytes=120; const qps=drivers/interval; const mbps=qps*bytes*8/1e6; console.log(\'GPS Write QPS:\',qps,\'req/s | Bang thong:\',mbps.toFixed(1),\'Mbps\');"',
        expectedOutput: 'GPS Write QPS: 50.000 req/s | Bang thong: 48.0 Mbps (nhẹ băng thông nhưng rất nặng số lượng thao tác ghi/s!).',
      },
    ],
    reflectionQuestions: [
      'Tại sao băng thông mạng của 50.000 gói GPS/giây chỉ tốn ~48 Mbps (rất nhỏ), nhưng một Database SQL truyền thống vẫn sẽ bị sập nếu ghi trực tiếp toàn bộ vào ổ đĩa?',
      'Nếu tài xế đang trong chuyến đi mà bị mất sóng 4G 2 phút trong hầm Thủ Thiêm, hệ thống nên xử lý lộ trình và tính cước thế nào?',
    ],
  },
  quiz: [
    {
      id: 'm11-03-q1',
      kind: 'single',
      prompt: 'Tại sao hệ thống gọi xe lưu tọa độ GPS trực tiếp của hàng trăm nghìn tài xế vào **Redis GEO (RAM)** thay vì cập nhật thẳng vào bảng PostgreSQL trên ổ đĩa?',
      options: [
        'Vì PostgreSQL không lưu được số thập phân',
        'Vì tốc độ cập nhật GPS cực cao (hàng trăm nghìn write/s) và dữ liệu vị trí cũ sau 4 giây không còn giá trị tìm xe — lưu RAM giúp đạt độ trễ < 5ms và tránh nát I/O ổ đĩa',
        'Vì Redis GEO miễn phí bản đồ vệ tinh',
        'Vì PostgreSQL không hỗ trợ truy vấn SELECT',
      ],
      correctIndex: 1,
      explanation: 'Dữ liệu GPS thời gian thực là dữ liệu "nóng, vòng đời ngắn, ghi cực dày" — cực kỳ phù hợp với Redis GEO trong RAM (chỉ ghi định kỳ xuống kho lịch sử nếu cần lưu vệt di chuyển).',
    },
    {
      id: 'm11-03-q2',
      kind: 'single',
      prompt: 'Cấu trúc không gian **Geohash** (dùng bên dưới Redis GEO) giúp tìm tài xế trong bán kính 2 km nhanh vượt trội bằng cách nào?',
      options: [
        'Gọi điện hỏi từng tài xế một',
        'Mã hóa tọa độ 2 chiều `(lat, lng)` thành 1 chuỗi/số nguyên 1 chiều sao cho các điểm gần nhau có chung tiền tố, cho phép tìm kiếm theo khoảng trên chỉ mục Sorted Set cực nhanh',
        'Tự động xóa hết tài xế ở xa quá 5 km',
        'Chuyển GPS sang địa chỉ IPv4',
      ],
      correctIndex: 1,
      explanation: 'Ánh xạ không gian 2D thành khóa 1D bảo toàn lân cận (space-filling curve) biến bài toán quét toàn bảng O(N) thành tra cứu chỉ mục O(log N).',
    },
    {
      id: 'm11-03-q3',
      kind: 'incident',
      context: 'Giờ cao điểm trời mưa, 2 khách hàng đứng cạnh nhau cùng bấm đặt xe trong cùng 10 mili-giây. Cả 2 worker của Dispatch Service đều gọi `GEOSEARCH` thấy Tài xế X đang rảnh ở gần nhất, và cả 2 cùng bắn thông báo nhận cuốc tới Tài xế X khiến hệ thống tạo ra 2 chuyến trùng cho 1 xe!',
      prompt: 'Cơ chế nào giải quyết triệt để lỗi tranh chấp đồng thời (Race Condition) này?',
      options: [
        'Chỉ cho phép 1 khách đặt xe mỗi giây trên toàn thành phố',
        'Sử dụng khóa phân tán nguyên tử trên Redis (`SET lock:driver:X trip_id NX EX 20`) trước khi gửi lời mời cuốc xe — chỉ chuyến thắng khóa mới được mời Tài xế X',
        'Tăng tần suất gửi GPS lên 10 lần/giây',
        'Dùng hình ảnh WebP cho bản đồ',
      ],
      correctIndex: 1,
      explanation: 'Lệnh `SET ... NX EX` của Redis thực thi nguyên tử, đảm bảo tại bất kỳ thời điểm nào chỉ tối đa 1 yêu cầu đặt xe được giữ quyền mời một tài xế cụ thể.',
    },
    {
      id: 'm11-03-q4',
      kind: 'single',
      prompt: 'Lý do chính khiến Uber phát triển lưới lục giác **H3** thay vì lưới hình vuông (Geohash) cho bài toán phân tích vùng và nhân giá (Surge Pricing) là gì?',
      options: [
        'Hình lục giác đẹp mắt hơn khi in báo cáo',
        'Trong lưới lục giác, khoảng cách từ tâm 1 ô tới tâm tất cả 6 ô hàng xóm đều bằng nhau hoàn toàn (không bị méo góc chéo như lưới vuông), giúp tính toán bán kính & phân bố cung-cầu đồng đều chính xác',
        'Hình vuông không vẽ được trên màn hình điện thoại',
        'Lục giác chiếm ít RAM gấp 100 lần',
      ],
      correctIndex: 1,
      explanation: 'Với ô vuông, 4 ô cạnh gần hơn 4 ô góc chéo (xa gấp √2 ≈ 1.41×), còn lưới lục giác có tính đối xứng khoảng cách hoàn hảo với mọi ô lân cận.',
    },
    {
      id: 'm11-03-q5',
      kind: 'single',
      prompt: 'Chiến lược **Sharding (Phân mảnh)** tự nhiên và hiệu quả nhất cho tầng Location & Matching của một ứng dụng gọi xe hoạt động khắp Việt Nam là gì?',
      options: [
        'Chia theo chữ cái đầu tên khách hàng (A–M, N–Z)',
        'Chia theo vùng địa lý / Thành phố (Ví dụ cụm Hà Nội, cụm TP.HCM, cụm Đà Nẵng) vì mọi thao tác tìm xe và ghép chuyến đều mang tính cục bộ theo địa lý',
        'Chia ngẫu nhiên bằng hàm `Math.random()`',
        'Dồn hết về 1 máy chủ ở Mỹ',
      ],
      correctIndex: 1,
      explanation: 'Dữ liệu gọi xe có tính địa phương hóa cực cao — sharding theo thành phố vừa mở rộng quy mô dễ dàng, vừa cô lập sự cố (TP.HCM quá tải không làm sập Hà Nội).',
    },
  ],
  interview: [
    {
      question: 'Trong luồng mời tài xế nhận cuốc (Offer 15 giây), nếu máy chủ Dispatch vừa đặt khóa `SET lock:driver:B trip_1 NX EX 20` xong rồi tự nhiên bị crash (sập nguồn) trước khi kịp gỡ khóa, Tài xế B có bị khóa vĩnh viễn không?',
      answer:
        'KHÔNG! Chính tham số **`EX 20` (TTL = 20 giây)** là van an toàn tự phục hồi: kể cả Dispatch server có sập nguồn ngay sau khi lấy khóa, sau tối đa 20 giây Redis tự động xóa khóa `lock:driver:B` để tài xế quay lại trạng thái rảnh và nhận cuốc mới bình thường! (Và khi giải phóng khóa chủ động trước hạn, phải dùng Lua script kiểm tra đúng giá trị `trip_1` mới `DEL` để không xóa nhầm khóa của người khác!).',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc end-to-end cho tính năng "Đặt xe & Theo dõi trực tiếp" tại TP.HCM',
    brief: `Giả sử TP.HCM có **150.000 tài xế hoạt động đồng thời** giờ cao điểm (gửi GPS mỗi 4 giây) và **2.000 yêu cầu đặt xe/phút**.
Hãy thiết kế ngắn gọn:
1) Cách lưu và lọc "tài xế ma" (Ghost Drivers) trên Redis GEO.
2) Luồng Matching gồm 3 bước (Lọc bán kính → Xếp hạng ETA → Khóa chống đặt trùng & Fallback khi tài xế từ chối).
3) Cách đẩy tọa độ trực tiếp về bản đồ khách sau khi ghép thành công và tối ưu pin cho app tài xế.`,
    rubric: [
      '30% Giải quyết đúng bài toán Redis GEO + cơ chế TTL phát hiện và dọn "tài xế ma"',
      '35% Luồng Matching có đủ: `GEOSEARCH` lọc thô → xếp hạng bằng ETA thực tế → `SET lock:driver NX EX` chống race condition + chuyển mời xe tiếp theo khi từ chối/timeout',
      '35% Trình bày rõ luồng Pub/Sub → WebSocket/SSE live tracking và chiến lược Adaptive Sampling tiết kiệm pin',
    ],
    sampleSolution: `- **1) Vị trí nóng & chống xe ma:** \`GEOADD drivers:hcm lng lat driver_id\` + \`SETEX driver:alive:{id} 30 1\`. Khi \`GEOSEARCH\` trả về ứng viên, lọc kiểm tra key \`alive\` tồn tại; job nền chạy mỗi phút \`ZREM\` tài xế hết hạn.\n- **2) Luồng Matching:** (a) \`GEOSEARCH\` bán kính 2 km lấy 10 xe → (b) gọi Routing Engine tính ETA đường thật, xếp hạng theo ETA + tỷ lệ nhận chuyến → (c) thử từng xe với \`SET lock:driver:{id} trip_id NX EX 20\` → gửi Offer 15s qua WS/Push → nếu từ chối hoặc quá 15s thì nhả khóa và mời xe thứ 2; nếu nhận → ghi ACID \`Trip DB (MATCHED)\` và gỡ xe khỏi pool rảnh.\n- **3) Live Tracking & Pin:** Khi đã ghép chuyến, tài xế gửi GPS mỗi 3–4s → \`Location Service\` publish vào kênh \`trip:{id}\` → WS Gateway đẩy xuống bản đồ khách (client nội suy chuyển động mượt). Khi xe đứng yên rảnh khách, app tự giảm tần suất gửi GPS xuống 20–30s để tiết kiệm pin.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một chiếc xe đang chạy trong khu vực ít tài xế (ngoại ô), gọi `GEOSEARCH` bán kính 2 km không thấy ai — hệ thống Matching nên làm gì tiếp theo?',
      expectedPoints: 'Áp dụng chiến lược **Expanding Radius Search (Mở rộng bán kính theo từng bậc)**: nếu 2 km trả về 0 xe → tự động mở rộng lên 4 km → 6 km (hoặc dùng vòng hàng xóm bậc 2 của H3), đồng thời xét thêm các tài xế **sắp kết thúc chuyến (Back-to-back dispatch)** có điểm trả khách cách vị trí người đặt dưới 1 km trong vòng 2 phút nữa!',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Dữ liệu vệt di chuyển GPS của các chuyến đi có cần lưu lại mãi trong Redis không? Nếu không thì lưu ở đâu để phục vụ khiếu nại "tài xế đi đường vòng" sau 1 tuần?',
      expectedPoints: 'KHÔNG lưu lịch sử trong Redis (quá đắt RAM)! Redis chỉ giữ **1 tọa độ mới nhất** để phục vụ tìm xe hiện tại. Đồng thời Location Service đẩy bất đồng bộ các điểm GPS của chuyến đang chạy vào **Kafka** → Worker gom nén thành 1 chuỗi đường đi (Encoded Polyline) mỗi 30 giây ghi xuống **Object Storage (S3) / Time-series DB (Cassandra/ClickHouse)** với chi phí siêu rẻ phục vụ tra cứu khiếu nại và huấn luyện mô hình dự đoán kẹt xe!',
    },
  ],
};

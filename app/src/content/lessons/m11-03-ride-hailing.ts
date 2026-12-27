import type { Lesson } from '../../types';

export const m11_03_ride_hailing: Lesson = {
  slug: 'm11-03-ride-hailing',
  module: 11,
  order: 3,
  code: '11.3',
  title: 'Case Study: Gọi xe thời gian thực (kiểu Grab / Uber)',
  subtitle:
    'Giải mã trọn vẹn kiến trúc định vị & ghép xe tốc độ cao từ số 0: xử lý 125.000 gói GPS/giây bằng Redis GEO, chỉ mục không gian Geohash & lưới lục giác Uber H3, xếp hạng ETA + Batch Matching, Distributed Lock chống 2 khách đặt trùng 1 xe và Live Tracking qua WebSocket/SSE.',
  minutes: 28,
  level: 'advanced',
  simulator: 'realtime-compare',
  practicalGoal: {
    goal: 'Thiết kế hoàn chỉnh kiến trúc hệ thống định vị & điều phối thời gian thực (gọi xe, giao đồ ăn, shipper giao hàng nhanh) chịu được hàng trăm nghìn lượt cập nhật GPS/giây, tìm xe gần nhất dưới 5ms và không bao giờ ghép trùng 2 khách vào cùng 1 tài xế.',
    applications: [
      {
        situation: 'Xây dựng tính năng "Tìm tài xế / shipper / cửa hàng gần bạn nhất" cho ứng dụng giao đồ ăn hoặc gọi xe',
        howYouUseIt:
          'Dùng `Redis GEO` (`GEOADD` / `GEOSEARCH`) hoặc lưới lục giác **Uber H3** kết hợp key `TTL` lọc "tài xế ma" thay vì quét bảng SQL theo công thức khoảng cách gây sập CPU Database.',
      },
      {
        situation: 'Ngăn lỗi tranh chấp (Race Condition) khi 2 khách đặt cùng 1 tài xế hoặc 2 shipper cùng bấm nhận 1 đơn hàng giờ cao điểm',
        howYouUseIt:
          'Áp dụng **Distributed Lock nguyên tử** trên Redis (`SET lock:driver:{id} trip_id NX EX 20`) kèm Lua script giải phóng khóa an toàn để đảm bảo tại mỗi thời điểm tối đa 1 yêu cầu giữ quyền mời tài xế.',
      },
      {
        situation: 'Tối ưu pin điện thoại và cước 4G cho app tài xế chạy ngoài đường 10 tiếng/ngày mà vẫn hiển thị xe chạy mượt 60fps trên bản đồ khách',
        howYouUseIt:
          'Cài đặt **Adaptive Sampling** (xe chạy gửi mỗi 3–4s, đứng yên hạ còn 20–30s) qua kết nối WebSocket/QUIC giữ sẵn, phía khách nội suy chuyển động (Interpolation) mượt mà và đẩy vệt GPS lịch sử qua Kafka xuống Object Storage.',
      },
    ],
    usedBy: ['Backend Engineer', 'System Architect', 'Mobile / Maps Engineer', 'SRE / Infrastructure Engineer'],
  },
  outcomes: [
    'Ước lượng chuẩn lưu lượng ghi GPS khổng lồ (**Write-heavy**) và giải thích vì sao phải tách **Tầng vị trí nóng trên RAM (Redis GEO)** khỏi **Tầng chuyến đi bền vững (ACID Trip DB)**',
    'Hiểu sâu bản chất **Geohash** (ô vuông) và **Uber H3** (lưới lục giác 6 hàng xóm đồng đều) biến truy vấn khoảng cách 2D thành tra cứu chỉ mục 1D chỉ mất **< 5ms**',
    'Thiết kế trọn vẹn quy trình **Matching 3 bước** (Lọc bán kính → Xếp hạng ETA đường thật / Batch Matching → **Distributed Lock `SET NX EX`** + Lua Unlock) chống ghép trùng tuyệt đối',
    'Vận hành luồng **Live Tracking qua Pub/Sub + WebSocket/SSE**, cô lập lỗi bằng **Sharding theo thành phố** và lưu vết hành trình siêu tiết kiệm qua Kafka + Encoded Polyline',
  ],
  nodes: [
    { id: 'driver', kind: 'phone', label: 'App Tài xế (500k xe)', sublabel: 'Bắn GPS mỗi 3–4 giây', x: 120, y: 115 },
    { id: 'rider', kind: 'phone', label: 'App Khách đặt xe', sublabel: 'Đặt chuyến tại Q.1', x: 120, y: 355 },
    { id: 'loc', kind: 'server', label: 'Location Service', sublabel: 'Nhận ~125k GPS/giây', x: 395, y: 115 },
    { id: 'geo', kind: 'cache', label: 'Redis GEO + Lock', sublabel: 'GEOSEARCH & SET NX', x: 665, y: 115 },
    { id: 'match', kind: 'server', label: 'Dispatch / Matching', sublabel: 'ETA + Ghép xe + Offer', x: 395, y: 355 },
    { id: 'tripdb', kind: 'db', label: 'Trip Database', sublabel: 'ACID Chuyến & Cước', x: 665, y: 355 },
    { id: 'pubsub', kind: 'queue', label: 'WS / Kafka Stream', sublabel: 'Live Map & Lịch sử', x: 865, y: 235 },
  ],
  edges: [
    { from: 'driver', to: 'loc', label: 'GPS (lat, lng) / 4s' },
    { from: 'loc', to: 'geo', label: 'GEOADD + TTL Alive' },
    { from: 'rider', to: 'match', label: 'POST /book & WSS' },
    { from: 'match', to: 'geo', label: 'GEOSEARCH + Lock' },
    { from: 'match', to: 'tripdb', label: 'Lưu chuyến ACID' },
    { from: 'loc', to: 'pubsub', label: 'Đẩy GPS chuyến chạy', dashed: true },
    { from: 'pubsub', to: 'rider', label: 'Stream vị trí xe', dashed: true },
    { from: 'match', to: 'driver', label: 'Offer 15s', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Bài toán Ghi cực nặng — 500.000 tài xế gửi GPS mỗi 4 giây sẽ đánh sập SQL DB!',
      shortTitle: '125k GPS/giây',
      phase: 'problem',
      body: 'Giờ cao điểm tại TP.HCM và Hà Nội có 500.000 tài xế bật app, mỗi xe gửi tọa độ `(lat, lng)` 4 giây một lần → tổng cộng **125.000 lượt ghi/giây**! Nếu ta chạy lệnh `UPDATE drivers SET lat = ..., lng = ...` thẳng vào PostgreSQL trên ổ đĩa và quét toàn bảng bằng công thức khoảng cách để tìm xe, I/O ổ đĩa và CPU Database sẽ quá tải sập ngay trong vài giây!',
      callouts: [
        {
          kind: 'key',
          title: 'Bản chất dữ liệu GPS thời gian thực: Nóng, ghi dày, vòng đời cực ngắn',
          text: 'Tọa độ của tài xế 4 giây trước đã lỗi thời ngay khi tọa độ mới tới — mất 1 điểm GPS không làm mất tiền của ai cả. Đừng lãng phí ổ đĩa SSD và WAL ACID đắt đỏ cho dữ liệu chỉ sống đúng 4 giây!',
        },
      ],
      visibleNodes: ['driver', 'loc', 'tripdb'],
      highlight: ['driver', 'loc'],
      packets: [
        { from: 'driver', to: 'loc', type: 'request', label: '125.000 gói GPS/giây!' },
        { from: 'loc', to: 'tripdb', type: 'error', label: 'Ghi thẳng SQL DB → Nghẽn I/O & CPU 100%!' },
      ],
      metrics: { 'Tốc độ ghi GPS': '≈ 125.000 write/s', 'SQL DB chịu nổi?': 'KHÔNG (bốc khói!)' },
    },
    {
      title: 'Bước 2: Lưu vị trí nóng trên RAM bằng Redis GEO + Key TTL diệt "Tài xế ma"!',
      shortTitle: 'Redis GEO RAM',
      phase: 'solution',
      body: 'Ta chuyển toàn bộ luồng ghi GPS nóng sang cụm **Redis GEO** (lưu 100% trong RAM, phân vùng theo từng thành phố `drivers:hcm`, `drivers:hn`). Mỗi lần nhận GPS, `Location Service` chạy `GEOADD drivers:hcm lng lat d_102` kèm khóa phụ **`SETEX driver:alive:d_102 30 1`**. Nếu tài xế tắt máy đột ngột quá 30 giây, khóa `alive` tự hết hạn giúp hệ thống lọc sạch "tài xế ma" (Ghost Drivers)!',
      visibleNodes: ['driver', 'loc', 'geo'],
      highlight: ['loc', 'geo'],
      packets: [
        { from: 'driver', to: 'loc', type: 'request', label: 'GPS (10.7769, 106.7009) — d_102' },
        { from: 'loc', to: 'geo', type: 'event', label: 'GEOADD drivers:hcm + SETEX alive 30s' },
      ],
      metrics: { 'Độ trễ ghi RAM': '< 1 ms', 'Chống tài xế ma': 'TTL 30 giây + ZREM nền' },
    },
    {
      title: 'Bước 3: Phép màu Geohash & Uber H3 — Biến bản đồ 2D thành chỉ mục 1D siêu tốc!',
      shortTitle: 'Geohash & H3',
      phase: 'setup',
      body: 'Làm sao tìm 10 xe trong bán kính 2 km giữa 500.000 xe mà không phải đo khoảng cách tới từng chiếc? **Geohash** (bên dưới Redis GEO) chia bản đồ thành lưới ô mã hóa tọa độ 2D `(lat, lng)` thành một số nguyên 52-bit trên **Sorted Set (ZSET)** sao cho các điểm gần nhau có chung tiền tố. Ở quy mô lớn hơn, Grab & Uber dùng lưới lục giác **H3** (6 ô hàng xóm cách tâm đều tăm tắp) để tìm xe và tính nhân giá giờ cao điểm (Surge Pricing) cực chuẩn!',
      callouts: [
        {
          kind: 'good',
          title: 'Biến O(N) thành O(log N) chỉ nhờ chia ô không gian',
          text: 'Thay vì tính khoảng cách với 500.000 tài xế khắp Việt Nam, hệ thống chỉ cần nhìn đúng ô chứa khách và các ô lân cận — giảm số phép tính xuống hàng nghìn lần!',
        },
      ],
      visibleNodes: ['geo'],
      highlight: ['geo'],
      packets: [],
      metrics: { 'Cấu trúc Redis GEO': 'Geohash 52-bit trên ZSET', 'Lưới nâng cao': 'Uber H3 (Hexagon)' },
    },
    {
      title: 'Bước 4: Khách đặt xe tại Quận 1 → Lọc thô top 10 tài xế gần nhất chỉ trong 3 mili-giây!',
      shortTitle: 'Lọc bán kính',
      phase: 'solution',
      body: 'Khách đứng trước Bitexco (10.7717, 106.7043) bấm "Đặt GrabCar". `Dispatch Service` gọi ngay `GEOSEARCH drivers:hcm FROMLONLAT 106.7043 10.7717 BYRADIUS 2 km ASC COUNT 10 WITHDIST`, lọc bỏ những tài xế đã hết hạn key `alive` hoặc đang bận chuyến khác. Toàn bộ bước lọc thô trả về danh sách 10 ứng viên tiềm năng nhất chỉ mất **~3 mili-giây**!',
      visibleNodes: ['rider', 'match', 'geo'],
      highlight: ['rider', 'match', 'geo'],
      packets: [
        { from: 'rider', to: 'match', type: 'request', label: 'POST /rides (10.7717, 106.7043)' },
        { from: 'match', to: 'geo', type: 'request', label: 'GEOSEARCH BYRADIUS 2 km COUNT 10' },
        { from: 'geo', to: 'match', type: 'response', label: 'Trả 10 ứng viên gần nhất (3ms!)' },
      ],
      metrics: { 'Thời gian tìm thô': '≈ 3 ms', 'Nếu 0 xe trong 2 km': 'Mở rộng lên 4 km → 6 km' },
    },
    {
      title: 'Bước 5: Xếp hạng bằng ETA đường thật & Batch Matching — Đường chim bay hay nói dối!',
      shortTitle: 'Xếp hạng ETA',
      phase: 'solution',
      body: 'Tài xế A cách khách chỉ 300m đường chim bay nhưng nằm **bên kia sông Sài Gòn** (đi vòng qua cầu Thủ Thiêm mất 12 phút!), còn Tài xế B cách 600m nhưng đi thẳng đường Hàm Nghi chỉ mất **2 phút**! Vì vậy `Dispatch Service` gọi **Routing Engine (OSRM / bản đồ đường phố)** tính **ETA di chuyển thực tế** cho 10 ứng viên, kết hợp gom nhóm **Batch Matching 2–3 giây** để tối ưu tổng thời gian chờ cho cả khu vực!',
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng bao giờ chọn tài xế chỉ dựa vào đường chim bay!',
          text: 'Sông ngòi, đường một chiều và kẹt xe giờ tan tầm làm cho xe gần nhất theo đường thẳng thường lại là xe đến đón chậm nhất. Đường chim bay chỉ dùng để lọc thô 10–15 xe ứng viên!',
        },
      ],
      visibleNodes: ['rider', 'match', 'geo'],
      highlight: ['match'],
      packets: [
        { from: 'match', to: 'geo', type: 'event', label: 'Lọc 10 xe → Tính ETA đường thật + Batch' },
        { from: 'match', to: 'driver', type: 'request', label: 'Ưu tiên #1: Tài xế B (ETA 2 phút!)' },
      ],
      metrics: { 'Lọc thô 10 xe': 'Đường chim bay (3ms)', 'Quyết định ghép': 'ETA thật + Tối ưu toàn cục' },
    },
    {
      title: 'Bước 6: Distributed Lock chống 2 khách đặt trúng CÙNG 1 tài xế trong cùng 1 mili-giây!',
      shortTitle: 'Khóa chống đúp',
      phase: 'solution',
      body: 'Lúc 17h30 trời mưa, khách An và khách Bình cùng đứng ở Bitexco bấm đặt xe trong cùng 10 mili-giây! Hai worker Dispatch cùng thấy Tài xế B có ETA tốt nhất. Để tuyệt đối không bắn 2 cuốc cho 1 tài xế, mỗi worker PHẢI giành khóa nguyên tử trên Redis trước: **`SET lock:driver:B trip_991 NX EX 20`**. Nhờ cờ `NX` nguyên tử, **chỉ đúng 1 chuyến thắng khóa** — worker của Bình nhận `nil` và lập tức chuyển sang khóa Tài xế C!',
      callouts: [
        {
          kind: 'changed',
          title: 'Tham số `EX 20` (TTL 20 giây) — Van an toàn chống chết khóa (Deadlock)',
          text: 'Nếu máy chủ Dispatch vừa giành khóa xong thì bị sập nguồn trước khi kịp mở khóa, Redis tự động hủy khóa sau 20 giây để Tài xế B không bị "đóng băng" vĩnh viễn!',
        },
      ],
      visibleNodes: ['rider', 'match', 'geo', 'driver'],
      highlight: ['geo', 'match'],
      packets: [
        { from: 'match', to: 'geo', type: 'request', label: 'An: SET lock:driver:B trip_991 NX EX 20 → OK!' },
        { from: 'match', to: 'geo', type: 'error', label: 'Bình: SET lock:driver:B trip_992 NX → nil (đổi xe C!)' },
      ],
      metrics: { 'Lệnh khóa nguyên tử': 'Redis SET NX EX', 'Tỷ lệ ghép trùng': '0%' },
    },
    {
      title: 'Bước 7: Bắn Offer 15 giây → Tài xế nhận chuyến → Chốt ACID vào Trip DB!',
      shortTitle: 'Offer & ACID',
      phase: 'solution',
      body: 'Worker thắng khóa bắn lời mời cuốc xe (**Offer 15 giây**) xuống App Tài xế B qua kết nối Push/WebSocket. Nếu Tài xế B **từ chối hoặc hết 15 giây**, worker chạy **Lua script** kiểm tra đúng chủ khóa `trip_991` rồi giải phóng khóa và mời Tài xế C ngay lập tức. Khi Tài xế B bấm **NHẬN CHUYẾN**, hệ thống ghi bền vững chuyến `#991 (MATCHED)` vào **Trip DB (ACID)** và gỡ Tài xế B khỏi pool xe rảnh trên Redis GEO!',
      visibleNodes: ['rider', 'match', 'geo', 'driver', 'tripdb'],
      highlight: ['driver', 'tripdb'],
      packets: [
        { from: 'match', to: 'driver', type: 'event', label: 'Offer chuyến #991 (đếm ngược 15s)' },
        { from: 'driver', to: 'match', type: 'response', label: 'Tài xế B: ACCEPT!' },
        { from: 'match', to: 'tripdb', type: 'event', label: 'INSERT trip #991 (MATCHED — ACID)' },
      ],
      metrics: { 'Lưu chuyến đi': 'PostgreSQL ACID', 'Gỡ khỏi pool rảnh': 'ZREM drivers:hcm d_B' },
    },
    {
      title: 'Bước 8: Live Tracking 60fps qua Pub/Sub + WebSocket & Lưu vết hành trình vào Kafka!',
      shortTitle: 'Live Tracking',
      phase: 'solution',
      body: 'Khi xe đang chạy đón khách, mỗi 3–4 giây Tài xế B gửi GPS lên `Location Service`. Dịch vụ này đẩy tọa độ sang **Pub/Sub & Kafka Stream**: (1) Nhánh nóng đẩy thẳng qua **WebSocket/SSE** xuống bản đồ khách (App khách dùng **Client-side Interpolation** vẽ chiếc xe trượt mượt 60fps dọc theo tuyến đường); (2) Nhánh lạnh gom nén các điểm GPS thành **Encoded Polyline** mỗi 30 giây lưu xuống S3/Cassandra để tính cước và giải quyết khiếu nại!',
      callouts: [
        {
          kind: 'good',
          title: 'Tiết kiệm pin điện thoại tài xế bằng Adaptive Sampling',
          text: 'Khi xe đang chạy nhanh trên đường, app gửi GPS mỗi 3–4 giây; khi xe dừng đèn đỏ hoặc đỗ uống trà đá chờ khách (`di chuyển < 15m`), app tự giảm tần suất xuống 20–30 giây/lần để không đốt pin và 4G!',
        },
      ],
      visibleNodes: ['driver', 'loc', 'pubsub', 'rider'],
      highlight: ['driver', 'pubsub', 'rider'],
      packets: [
        { from: 'driver', to: 'loc', type: 'request', label: 'GPS mới (cách khách 350m)' },
        { from: 'loc', to: 'pubsub', type: 'event', label: 'Publish trip:991 + Kafka Polyline' },
        { from: 'pubsub', to: 'rider', type: 'response', label: 'WSS: Xe đang rẽ đường Lê Lợi (60fps)' },
      ],
      metrics: { 'Tần suất đẩy GPS': '3–4s/lần (đang chạy)', 'Vẽ bản đồ mượt': 'Interpolation 60fps' },
    },
    {
      title: 'Bước 9: Tóm tắt — Tách tầng Nóng (RAM theo thành phố) & Tầng Bền vững (ACID + Kafka)',
      shortTitle: 'Tóm tắt nóng',
      phase: 'recap',
      body: 'Bí mật giúp Grab & Uber phục vụ hàng triệu chuyến/ngày: **(1) Tách đường nóng–lạnh**: vị trí GPS thay đổi liên tục lưu ở **Redis GEO / H3** trong RAM (chia cụm theo thành phố HN / HCM / ĐN), còn chuyến đi & tiền cước lưu **Trip DB (ACID)**; **(2) Matching thông minh**: lọc thô Geohash → ETA đường thật → **Distributed Lock `SET NX EX`**; **(3) Live Tracking & Lịch sử**: WebSocket/SSE mượt mà + Kafka gom Polyline siêu rẻ.',
      visibleNodes: ['driver', 'rider', 'loc', 'geo', 'match', 'tripdb', 'pubsub'],
      highlight: ['geo', 'match', 'tripdb', 'pubsub'],
      packets: [
        { from: 'driver', to: 'geo', type: 'event', label: 'Đường nóng (RAM, < 5ms)' },
        { from: 'match', to: 'tripdb', type: 'response', label: 'Chuyến đi & Tiền (ACID)' },
        { from: 'loc', to: 'pubsub', type: 'event', label: 'Live Map & Lịch sử S3' },
      ],
      metrics: { 'Sharding tự nhiên': 'Theo Thành phố (HCM / HN / ĐN)', 'Cô lập sự cố': '100% theo vùng' },
    },
  ],
  theory: {
    intro:
      'Ứng dụng gọi xe thời gian thực là bài toán kinh điển hội tụ 4 thử thách khó nhất của Hệ thống Phân tán: **Ghi tần suất cực cao (High-Frequency Location Ingestion)**, **Chỉ mục không gian (Geospatial Indexing)**, **Điều phối đồng thời chống ghép trùng (Distributed Locking & Matching)** và **Truyền phát thời gian thực ổn định trên mạng di động (Live Tracking)**.',
    beginnerAnalogy: {
      headline: 'Redis GEO + H3 + Distributed Lock giống hệt "Bản đồ chia ô lục giác + Bảng nam châm + Thẻ giữ chỗ" ở tổng đài taxi!',
      story:
        '- Hãy tưởng tượng bạn điều hành tổng đài taxi có **500.000 xe** khắp Việt Nam. Nếu mỗi lần có khách gọi ở Quận 1 bạn lại lấy thước dây đo từ Quận 1 tới cả 500.000 xe (tính cả xe đang ở Hà Nội!), bạn sẽ kiệt sức ngay lập tức.\n- Thay vào đó, tổng đài trải tấm bản đồ chia sẵn thành các **ô lục giác đánh mã số (`Geohash / Uber H3`)** và chỉ đặt **bảng nam châm (RAM — Redis GEO)** riêng cho từng thành phố. Xe di chuyển tới đâu, nhân viên nhấc viên nam châm đặt sang ô mới trong nháy mắt — không cần viết vào cuốn sổ giấy dày cộp!\n- Khi khách ở ô Quận 1 gọi, tổng đài chỉ liếc đúng ô Quận 1 và **6 ô hàng xóm** là thấy ngay 10 chiếc xe gần nhất, rồi xem bản đồ giao thông để chọn xe nào đi đường thật nhanh nhất (**ETA**).\n- Nếu có 2 tổng đài viên cùng chấm anh Tài xế Hùng đang rảnh, ai nhanh tay **kẹp chiếc kẹp gỗ "Đang mời cuốc #991 — tối đa 20 giây"** lên tên anh Hùng trước thì được gọi bộ đàm (**Distributed Lock `SET NX EX`**); người kia thấy kẹp rồi lập tức chuyển sang gọi anh Dũng!\n- Chỉ khi anh Hùng bấm nhận và hoàn tất chuyến, tổng đài mới ghi trịnh trọng lộ trình và tiền cước vào **cuốn sổ cái chính thức (Trip DB ACID)**!',
      mapping: [
        {
          realLife: 'Tấm bảng nam châm di chuyển vị trí xe liên tục trên tường',
          techConcept: 'Redis GEO (In-memory Sorted Set)',
          meaning: 'Chịu được hàng trăm nghìn lượt ghi GPS/giây với độ trễ < 2ms, tránh làm nát ổ đĩa SQL.',
        },
        {
          realLife: 'Chia bản đồ thành các ô lục giác có mã số ngắn',
          techConcept: 'Geohash / Uber H3 Spatial Index',
          meaning: 'Biến tọa độ 2D thành khóa 1D để tìm xe lân cận O(log N) và tính nhân giá giờ cao điểm (Surge) cực chuẩn.',
        },
        {
          realLife: 'Gỡ bỏ nam châm của xe nào đã mất liên lạc bộ đàm quá 30 giây',
          techConcept: 'Liveness Key (`SETEX driver:alive 30`)',
          meaning: 'Loại bỏ "Tài xế ma" (Ghost Drivers) đã tắt app hoặc hết pin khỏi danh sách mời chuyến.',
        },
        {
          realLife: 'Kẹp thẻ giữ chỗ 20 giây lên tên tài xế đang được mời cuốc',
          techConcept: 'Distributed Lock (`SET key val NX EX 20`) + Lua Unlock',
          meaning: 'Loại trừ lẫn nhau (Mutual Exclusion) tuyệt đối, không bao giờ gán 2 khách cho 1 xe cùng lúc.',
        },
        {
          realLife: 'Ghi chép chính thức hợp đồng chuyến đi & tiền cước vào sổ cái',
          techConcept: 'Trip DB (PostgreSQL ACID) + Kafka Polyline S3',
          meaning: 'Lưu bền vững trạng thái chuyến, cước phí và vệt di chuyển để thanh toán và xử lý khiếu nại.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Napkin Math tải ghi GPS & Vì sao tách Tầng vị trí nóng (RAM) khỏi Trip DB (ACID)',
        paragraphs: [
          'Trước khi chọn công nghệ, một Principal Engineer luôn làm phép tính nhẩm (Back-of-the-envelope). Giả sử siêu ứng dụng có **500.000 tài xế hoạt động đồng thời** giờ cao điểm, mỗi xe gửi 1 gói GPS nặng ~120 bytes (gồm `driver_id`, `lat`, `lng`, `heading`, `speed`, `timestamp`) mỗi **4 giây**:',
          '- **Số lượt ghi (Write QPS):** `500.000 / 4 = 125.000 write/giây`.',
          '- **Băng thông mạng đầu vào:** `125.000 × 120 bytes × 8 bit ≈ 120 Mbps` — con số băng thông rất nhỏ (chỉ tương đương 1 đường truyền cáp quang văn phòng!), **NHƯNG** `125.000` lệnh `UPDATE` có đánh chỉ mục địa lý (R-Tree / PostGIS) mỗi giây sẽ làm nghẽn hoàn toàn ổ đĩa ghi WAL và khóa bảng của một cụm PostgreSQL truyền thống!',
          '- **Dung lượng RAM lưu vị trí nóng:** Mỗi phần tử trong Redis GEO tốn ~120 bytes → `500.000 × 120 bytes ≈ 60 MB` RAM! Toàn bộ 500.000 tài xế cả nước nằm gọn lỏn trong vỏn vẹn **60 MB RAM** và được phân mảnh tự nhiên theo từng thành phố (`drivers:hcm`, `drivers:hn`, `drivers:dn`). Nhờ vậy ta đạt độ trễ đọc/ghi **< 2ms** mà chi phí hạ tầng siêu rẻ!',
        ],
      },
      {
        heading: '2. So sánh 3 cấu trúc Chỉ mục Không gian: Geohash vs Uber H3 vs QuadTree',
        paragraphs: [
          'Để tìm các xe gần khách mà không quét toàn bộ danh sách, mọi hệ thống bản đồ đều biến tọa độ 2 chiều `(lat, lng)` thành một cấu trúc chỉ mục không gian. Tùy vào mục tiêu (chỉ cần tìm xe gần hay còn cần tính nhân giá Surge Pricing & dự báo cung–cầu theo khu vực), ta chọn 1 trong 3 cấu trúc sau:',
        ],
        table: {
          headers: ['Cấu trúc không gian', 'Hình dạng ô lưới', 'Ưu điểm nổi bật', 'Nhược điểm & Lưu ý thực tế'],
          rows: [
            [
              '**Geohash / Redis GEO**',
              'Hình chữ nhật lồng nhau (mã hóa Z-order 52-bit)',
              'Tích hợp sẵn ngay trong Redis (`GEOADD`, `GEOSEARCH`), triển khai trong 1 buổi, tìm bán kính 2 km chỉ mất < 5ms.',
              '**Edge Case biên giới**: 2 điểm cách nhau 10m nhưng nằm 2 bên đường chia ô có thể khác hẳn tiền tố chuỗi → luôn phải truy vấn **ô tâm + 8 ô xung quanh** (`GEOSEARCH` tự làm sẵn!).',
            ],
            [
              '**Uber H3**',
              'Lưới **Lục giác phân cấp (Hexagon)** (16 cấp độ phân giải)',
              'Khoảng cách từ tâm 1 ô tới tâm cả **6 ô hàng xóm đều bằng nhau 100%** (khác lưới vuông có 4 góc chéo xa gấp √2 ≈ 1.41×) → lý tưởng tuyệt đối cho **Surge Pricing**, bản đồ nhiệt cung–cầu và gom nhóm khu vực!',
              'Không có sẵn trong Redis gốc; cần thư viện `h3-js` / `h3-go` tính mã ô `h3Index` ở tầng ứng dụng rồi lưu vào Redis Set/Hash theo từng ô lục giác.',
            ],
            [
              '**QuadTree**',
              'Cây 4 nhánh chia nhỏ động theo mật độ xe',
              'Tự thích nghi mật độ: Quận 1 đông xe tự chia ô siêu nhỏ (200m), ngoại ô thưa xe giữ ô lớn (5 km) → mỗi nút lá luôn chứa số lượng xe cân bằng.',
              'Tốn công quản lý bộ nhớ cây và khóa đồng bộ khi hàng trăm nghìn tài xế liên tục di chuyển vượt ranh giới nút lá mỗi 4 giây.',
            ],
          ],
        },
      },
      {
        heading: '3. Kịch bản Redis GEO + Khóa phân tán `SET NX EX` + Lua Script giải phóng khóa an toàn',
        paragraphs: [
          'Một lỗi kinh điển khi dùng Distributed Lock trên Redis là khi tài xế từ chối chuyến (hoặc timeout), code gọi thẳng lệnh `DEL lock:driver:d_102` mà **không kiểm tra xem mình có còn là chủ khóa hay không**! Giả sử Worker A bị treo GC 25 giây (khóa 20 giây của A đã tự hết hạn và Worker B đã giành được khóa mới cho `trip_992`), lúc Worker A tỉnh dậy gọi `DEL` sẽ **xóa nhầm khóa của Worker B**, gây ra ghép trùng 2 khách vào 1 xe!',
          'Cách chuẩn Senior bắt buộc dùng **Lua Script nguyên tử** để chỉ xóa khóa khi giá trị đang lưu đúng bằng `trip_id` của chính mình:',
        ],
        code: {
          language: 'text',
          caption: 'Bộ lệnh Redis hoàn chỉnh: Cập nhật GPS, Tìm xe, Khóa chống đúp & Lua Unlock an toàn',
          content: `# 1. Tai xe d_102 ban GPS moi tai TP.HCM (moi 4 giay):
GEOADD drivers:hcm 106.7009 10.7769 "d_102"
SETEX  driver:alive:d_102 30 "1"   # Van chong "Tai xe ma" (Ghost Driver)

# 2. Khach dat xe tai Bitexco -> tim 10 tai xe gan nhat trong ban kinh 2 km:
GEOSEARCH drivers:hcm FROMLONLAT 106.7043 10.7717 BYRADIUS 2 km ASC COUNT 10 WITHDIST

# 3. Gianh khoa doc quyen 20 giay truoc khi ban Offer 15 giay cho d_102:
SET lock:driver:d_102 "trip_991" NX EX 20
# -> Tra ve "OK": Chi dung trip_991 duoc moi d_102!
# -> Tra ve nil : d_102 dang xem cuoc khac -> chuyen ngay sang ung vien #2!

# 4. Neu tai xe TU CHOI cuoc, giai phong khoa AN TOAN bang Lua Script nguyen tu:
# (Chi xoa neu chu khoa dung la "trip_991", tranh xoa nham khoa cua trip_992!)
EVAL "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end" 1 lock:driver:d_102 "trip_991"`,
        },
      },
      {
        heading: '4. Từ Greedy Matching đến Batch Matching & Tính ETA đường thật (Routing Engine)',
        paragraphs: [
          'Nếu hệ thống cứ thấy khách nào đặt là lập tức ghép ngay với xe gần nhất tại mili-giây đó (**Greedy Matching**), kết quả toàn cục thường rất tệ! Ví dụ: Khách 1 đứng ở Quận 1 (cách Xe A 5 phút), 1 giây sau Khách 2 đứng ngay cạnh Xe A (chỉ cách 30 giây!) và Xe B cách Khách 1 chỉ 2 phút. Ghép vội làm tổng thời gian chờ của 2 khách thành 5 + 4 = 9 phút thay vì 2 + 0.5 = 2.5 phút!',
          'Đó là lý do Grab và Uber áp dụng **Batch Matching (Ghép cặp theo cửa sổ 2–5 giây)**: gom các yêu cầu đặt xe và tài xế rảnh trong cùng vùng H3 lại, dùng Routing Engine (như OSRM / Valhalla dựa trên dữ liệu bản đồ đường một chiều + kẹt xe thời gian thực) tính ma trận **ETA đường thật**, rồi giải bài toán tối ưu ghép cặp hai phía (**Hungarian Algorithm / Min-Cost Bipartite Matching**) để giảm 15–25% tổng thời gian đón khách trên toàn thành phố!',
        ],
        table: {
          headers: ['Chiến lược Matching', 'Cách hoạt động', 'Ưu điểm', 'Đánh đổi (Trade-off)'],
          rows: [
            ['**Greedy Nearest** (Ghép tham lam tức thì)', 'Gặp yêu cầu là mời ngay xe gần nhất tại thời điểm đó.', 'Code đơn giản, phản hồi tức thì ở nơi ít người.', 'Tối ưu cục bộ kém giờ cao điểm; hay để khách phải đợi xe chạy đường vòng.'],
            ['**Batch Matching** (Cửa sổ 2–5s + ETA)', 'Gom N khách và M xe trong 2–5 giây, giải bài toán tối ưu tổng ETA toàn cục.', 'Giảm 15–25% thời gian chờ trung bình và giảm tỷ lệ tài xế hủy chuyến.', 'Khách thấy chữ *"Đang tìm tài xế..."* thêm 2–3 giây nhưng tổng thời gian xe tới đón lại nhanh hơn nhiều phút!'],
            ['**Back-to-Back Dispatch** (Chuyến gối đầu)', 'Xét thêm cả các tài xế đang chở khách nhưng còn < 2 phút nữa sẽ trả khách ngay gần điểm đón mới.', 'Tăng nguồn cung xe giờ cao điểm thêm 20–30%, tài xế không phải chạy xe rỗng.', 'Cần dự báo chính xác thời điểm hoàn tất chuyến hiện tại để không bắt khách mới đợi quá lâu.'],
          ],
        },
      },
      {
        heading: '5. Live Tracking mượt 60fps, Adaptive Sampling tiết kiệm pin & Lưu vết hành trình',
        paragraphs: [
          'Sau khi chuyến `#991` được chốt, ta cần giải đồng thời 3 bài toán thực tế trên điện thoại di động: **hiện xe chạy mượt trên bản đồ khách**, **không làm tụt pin điện thoại tài xế** và **lưu đủ bằng chứng lộ trình để tính cước / xử lý khiếu nại**.',
        ],
        code: {
          language: 'javascript',
          caption: 'Logic Adaptive Sampling trên App Tài xế & Map-Matching/Interpolation trên App Khách',
          content: `// 1. Adaptive Sampling tren App Tai xe (Tiet kiem pin & 4G):
function getGpsIntervalMs(driverState) {
  if (driverState.status === 'ON_TRIP') return 3000;      // Dang cho khach: 3 giay/lan
  if (driverState.speedKmh > 10)        return 5000;      // Dang chay rong: 5 giay/lan
  if (driverState.movedMeters < 15)     return 25000;     // Dung yen cho khach: 25 giay/lan!
  return 10000;
}

// 2. Payload gon nhe gui qua WebSocket giu san (tranh bat tay TLS moi moi 3s):
const gpsPacket = {
  d: 'd_102',        // driverId
  t: 1735000120,     // unix timestamp (giay)
  lat: 10.77215,
  lng: 106.70382,
  hdg: 135,          // huong mui xe (0..359 do) de xoay icon xe chuan huong duong!
  spd: 28            // km/h de App khach noi suy (interpolate) truot muot 60fps
};`,
        },
      },
    ],
    edgeCases: [
      {
        title: '"Tài xế ma" (Ghost Drivers) vẫn hiện đầy bản đồ dù đã tắt 4G hoặc hết pin!',
        scenario: 'Redis `GEOADD` lưu toàn bộ tài xế trong một Sorted Set `drivers:hcm`, nhưng Redis KHÔNG hỗ trợ đặt thời gian hết hạn (TTL) cho từng phần tử lẻ bên trong Sorted Set!',
        impact: 'Tài xế tắt điện thoại về nhà ngủ từ 10 giờ đêm, nhưng tọa độ cuối cùng của họ vẫn nằm mãi ở Quận 1 → hệ thống liên tục gửi Offer vào "xe ma", tốn 15 giây timeout mỗi lần khiến khách chờ mỏi cổ rồi hủy đặt xe!',
        mitigation: 'Ghi song song 1 khóa phụ `SETEX driver:alive:{id} 30 "1"` mỗi lần nhận GPS (hoặc lưu timestamp vào Hash). Khi `GEOSEARCH` trả về 10 ứng viên, pipeline lệnh `MGET` kiểm tra khóa `alive` trong < 1ms để lọc bỏ xe offline; đồng thời chạy worker nền định kỳ `ZREM` dọn sạch phần tử quá hạn khỏi `drivers:hcm`!',
      },
      {
        title: 'Mất sóng 4G hoàn toàn khi xe chạy qua hầm Thủ Thiêm hoặc tầng hầm trung tâm thương mại',
        scenario: 'Tài xế đang chở khách qua hầm Thủ Thiêm 2 phút bị mất sạch sóng di động — không gửi được gói GPS nào lên `Location Service`.',
        impact: 'Nếu tính cước ngây thơ chỉ bằng tổng khoảng cách các điểm GPS server nhận được, cước phí có thể bị hụt hoặc biểu tượng xe trên bản đồ khách đột ngột "dịch chuyển tức thời" xuyên tường!',
        mitigation: 'App tài xế **lưu đệm (local buffer)** các điểm GPS (hoặc cảm biến gia tốc/Dead Reckoning) vào SQLite trên máy, ngay khi ra khỏi hầm có sóng trở lại sẽ gửi bù cả lô (batch upload) kèm timestamp. Phía Backend dùng thuật toán **Map-Matching (Snap-to-Road)** khớp vệt GPS vào lưới đường thật để tính đúng quãng đường thực tế.',
      },
      {
        title: 'Tài xế ở vùng ngoại ô vắng xe → `GEOSEARCH` 2 km trả về rỗng (0 ứng viên)!',
        scenario: 'Khách đặt xe lúc 11 giờ đêm tại Củ Chi hoặc Sóc Sơn — trong bán kính 2 km không có bất kỳ tài xế rảnh nào.',
        impact: 'Nếu hệ thống chỉ tìm cứng 2 km rồi báo ngay *"Không có tài xế"*, tỷ lệ hủy đơn (Unfulfilled Rate) vùng ven tăng vọt!',
        mitigation: 'Áp dụng **Expanding Radius Search (Mở rộng bán kính theo bậc)**: tự động mở rộng 2 km → 4 km → 7 km (hoặc lấy vòng hàng xóm bậc 2, bậc 3 của lưới H3), đồng thời xét thêm nhóm tài xế **Back-to-Back** sắp trả khách trong bán kính 1.5 km trong vòng 3 phút tới!',
      },
      {
        title: 'Giả mạo GPS (Fake GPS) để gian lận vị trí đón sân bay hoặc trục lợi thưởng tài xế',
        scenario: 'Một số tài xế cài ứng dụng giả lập GPS trên Android để "nhảy" tọa độ từ nhà mình vào sảnh sân bay Tân Sơn Nhất nhằm xếp hàng nhận cuốc đường dài trước!',
        impact: 'Phá vỡ công bằng xếp hàng sân bay và khiến khách đặt xe thấy app báo xe ở ngay sảnh nhưng thực tế tài xế cách tận 10 km!',
        mitigation: 'Kết hợp kiểm tra phía client (phát hiện Mock Location / thiết bị root) VÀ kiểm tra vật lý phía Backend (**Impossible Travel Detection**): nếu giữa 2 gói GPS cách nhau 4 giây mà vị trí dịch chuyển > 200m (tương đương vận tốc > 180 km/h trong nội đô!) hoặc lệch hẳn với trạm phát sóng Cell-ID/Wi-Fi xung quanh → gắn cờ cảnh báo và tạm chặn nhận cuốc!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách phân vùng (Sharding) hệ thống Location & Dispatch toàn quốc / Đông Nam Á',
        junior: 'Dồn toàn bộ hàng triệu tài xế từ Hà Nội, TP.HCM, Bangkok, Singapore vào chung 1 instance Redis duy nhất → nghẽn đơn luồng CPU và tốn mạng xuyên quốc gia.',
        senior: 'Phân mảnh tự nhiên theo **Khu vực địa lý / Thành phố (`drivers:hcm`, `drivers:hn`, `drivers:sg`)**! Khách ở Hà Nội không bao giờ cần gọi xe ở TP.HCM → mở rộng ngang tuyến tính và cô lập bán kính sự cố (Blast Radius) theo từng thành phố!',
      },
      {
        topic: 'Cách mở khóa Distributed Lock khi tài xế từ chối chuyến trên Redis',
        junior: 'Gọi thẳng lệnh `redis.del("lock:driver:" + driverId)` ngay khi tài xế bấm Từ chối.',
        senior: 'Bắt buộc dùng **Lua Script kiểm tra đúng giá trị `trip_id` sở hữu rồi mới `DEL`** để tránh trường hợp worker cũ bị lag/GC quá hạn TTL vô tình xóa nhầm khóa của một chuyến mới vừa giành được!',
      },
      {
        topic: 'Cách lưu lịch sử vệt di chuyển GPS của hàng triệu chuyến xe để giải quyết khiếu nại',
        junior: 'Lưu nguyên danh sách hàng nghìn điểm tọa độ lịch sử của mọi chuyến đi ngay trong Redis hoặc bảng `trip_gps_points` khổng lồ trên PostgreSQL chính.',
        senior: 'Redis chỉ giữ **1 vị trí mới nhất**; còn vệt hành trình đẩy bất đồng bộ vào **Kafka** → Worker nén thành chuỗi **Encoded Polyline** (nhẹ hơn 10×) ghi theo lô xuống **Object Storage (S3) / Cassandra / ClickHouse** với chi phí siêu rẻ!',
      },
      {
        topic: 'Cách tối ưu ghép xe lúc giờ cao điểm trời mưa',
        junior: 'Gặp khách nào là ghép ngay lập tức với xe gần nhất theo khoảng cách đường chim bay.',
        senior: 'Dùng **Batch Matching (cửa sổ 2–4 giây)** kết hợp **ETA đường thật** từ Routing Engine và **H3 Surge Pricing** để tối ưu tổng thời gian đón của cả khu vực và điều tiết cung–cầu.',
      },
    ],
    myths: [
      {
        myth: 'Cứ ghép khách với tài xế gần nhất theo đường chim bay là khách sẽ được đón nhanh nhất.',
        truth: 'Sai! Đường chim bay bỏ qua sông ngòi, dải phân cách, đường một chiều và điểm kẹt xe. Hơn nữa, ghép tham lam từng cặp (Greedy) kém hơn hẳn **Batch Matching 2–4 giây** kết hợp **ETA đường thật** (giúp giảm trung bình 15–25% thời gian chờ cho cả thành phố).',
      },
      {
        myth: 'Lưu GPS vào Redis GEO xong là chỉ cần đặt TTL là tài xế offline sẽ tự biến mất khỏi bản đồ.',
        truth: 'Sai kỹ thuật! Trong Redis, lệnh `EXPIRE` chỉ áp dụng cho **toàn bộ key Sorted Set `drivers:hcm`**, KHÔNG áp dụng cho từng phần tử (`member`) bên trong! Nếu không có khóa phụ `driver:alive:{id}` (có TTL 30s) kết hợp job dọn `ZREM`, bản đồ của bạn sẽ đầy rẫy "Tài xế ma"!',
      },
      {
        myth: 'Để thấy xe chạy mượt 60 khung hình/giây trên bản đồ khách, App tài xế phải gửi GPS lên server 60 lần/giây!',
        truth: 'Hoàn toàn không! Gửi 60 gói/giây sẽ đốt sạch pin trong 30 phút và đánh sập hạ tầng mạng. App tài xế chỉ gửi **1 gói mỗi 3–4 giây** (kèm góc hướng `heading` và vận tốc); App khách tự dùng **Interpolation + Map-Matching** nội suy chuyển động trơn tru 60fps giữa 2 điểm tọa độ!',
      },
      {
        myth: 'Chỉ cần khóa `SET lock:driver:B trip_1 NX EX 20` trên Redis là không bao giờ cần lưu trạng thái trong SQL Database nữa.',
        truth: 'Redis là bộ nhớ đệm tối ưu tốc độ khóa tạm (Offer 15s) chứ không thay thế cơ sở dữ liệu giao dịch! Ngay khi tài xế bấm Nhận chuyến, bắt buộc ghi xuống **Trip DB (ACID)** với ràng buộc nghiệp vụ để đảm bảo không mất chuyến đi, giá cước và lịch sử thanh toán kể cả khi Redis bị khởi động lại.',
      },
    ],
    references: [
      { label: 'Uber Engineering — H3: Uber\'s Hexagonal Hierarchical Spatial Index', url: 'https://www.uber.com/blog/h3/' },
      { label: 'Redis Documentation — Geospatial Indexes (GEOADD / GEOSEARCH)', url: 'https://redis.io/docs/latest/develop/data-types/geospatial/' },
      { label: 'Redis Documentation — Distributed Locks with Redis (SET NX PX & Lua Unlock)', url: 'https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/' },
      { label: 'Grab Engineering Blog — Real-time Location & Dispatch Architecture', url: 'https://engineering.grab.com/' },
    ],
  },
  realWorld: [
    {
      app: 'Grab tại Đông Nam Á & Việt Nam',
      tag: 'H3 & Batch Matching',
      title: 'Tại sao 17h30 trời mưa ở Hà Nội & TP.HCM, App hiển thị "Đang tìm tài xế..." mất 3–5 giây rồi mới ghép?',
      story:
        'Thay vì ghép vội từng yêu cầu rời rạc ngay trong 50ms, hệ thống Dispatch của Grab gom các yêu cầu đặt xe và tài xế khả dụng trong từng cụm ô lục giác **H3** vào một **cửa sổ Batch ngắn vài giây**. Trong vài giây đó, thuật toán tối ưu toàn cục tính ma trận **ETA đường thật** (kể cả ảnh hưởng ngập lụt / kẹt xe từ dữ liệu GPS của chính hàng chục nghìn xe đang chạy!) để tìm phương án ghép có tổng thời gian đón ngắn nhất — đồng thời tính hệ số Surge Pricing theo tỷ lệ cung/cầu trên từng ô lục giác H3 nhằm điều hướng tài xế rảnh chạy sang vùng thiếu xe.',
      takeaway: 'Chủ động trì hoãn 2–3 giây để tối ưu ghép cặp toàn cục lại giúp khách đón được xe nhanh hơn nhiều phút và giảm hẳn tỷ lệ tài xế hủy chuyến!',
    },
    {
      app: 'Uber (H3 & Ringpop / Geo-Sharding)',
      tag: 'Hexagonal Grid H3',
      title: 'Vì sao Uber phải tự sáng tạo ra chuẩn mã nguồn mở H3 thay vì dùng Geohash hình vuông?',
      story:
        'Khi Uber tính giá tăng giờ cao điểm (Surge Pricing) bằng lưới hình vuông truyền thống, họ gặp lỗi méo hình học nghiêm trọng: từ tâm một ô vuông tới 4 ô cạnh là 1 đơn vị khoảng cách, nhưng tới 4 ô góc chéo lại xa tới √2 ≈ 1.41 lần, gây ra những "vách đá nhảy giá" bất hợp lý chỉ cách nhau vài chục mét! Đội kỹ sư Uber đã phát minh ra lưới lục giác phân cấp **H3** phủ kín toàn cầu — nơi mọi ô hàng xóm đều cách tâm 1 khoảng bằng nhau hoàn hảo, sau đó mở mã nguồn và trở thành tiêu chuẩn công nghiệp cho cả Grab, DoorDash và ngành Logistics toàn cầu.',
      takeaway: 'Chọn đúng cấu trúc dữ liệu không gian (Hexagon vs Square) không chỉ là chuyện tốc độ mà quyết định trực tiếp độ chính xác của mô hình kinh doanh!',
    },
    {
      app: 'Be / Xanh SM / ShopeeFood tại Việt Nam',
      tag: 'Adaptive Sampling & Map-Matching',
      title: 'Giữ hàng trăm nghìn tài xế xe máy chạy cả ngày ngoài đường không nóng máy và không lệch GPS ở phố nhỏ',
      story:
        'Tại các ngõ nhỏ dày đặc ở Hà Nội và TP.HCM, tín hiệu GPS trên điện thoại giá rẻ thường bị nhiễu lệch 15–30 mét (nhảy sang con phố song song). Các đội ngũ kỹ thuật gọi xe & giao đồ ăn tại Việt Nam kết hợp 2 lớp tối ưu: trên App tài xế bật **Adaptive Sampling** qua kết nối dài hạn để giảm 60% tiêu hao pin lúc đứng chờ đơn; trên Backend áp dụng bộ lọc **Kalman Filter + Map-Matching** bám sát tọa độ vào mạng lưới đường phố thực tế (kể cả hẻm xe máy) trước khi tính ETA và vẽ lên bản đồ khách.',
      takeaway: 'Dữ liệu GPS ngoài đời thật luôn nhiễu và tốn pin — kỹ sư thực chiến luôn thiết kế thêm lớp lọc nhiễu, thích ứng pin và dự phòng mất sóng.',
    },
  ],
  lab: {
    summary:
      'Thực hành trực tiếp trên Windows PowerShell với Node.js: tính toán Napkin Math tải ghi GPS của thành phố 200.000 xe, viết hàm tính khoảng cách **Haversine** lọc bán kính 2 km, mô phỏng **Distributed Lock (`NX`) + Safe Unlock** chống 2 khách đặt trùng 1 tài xế và mô phỏng lọc **"Tài xế ma" bằng TTL**.',
    tools: ['Windows PowerShell', 'Node.js'],
    steps: [
      {
        title: 'Bước 1: Napkin Math — Tính QPS ghi GPS, băng thông và lượng RAM cần cho 200.000 tài xế',
        instruction:
          'Chạy lệnh Node.js sau trên PowerShell để thấy nghịch lý thú vị: băng thông mạng và RAM của 200.000 tài xế rất nhỏ, nhưng số lượt ghi/giây (Write QPS) lại đủ sức đánh sập ổ đĩa SQL!',
        command:
          'node -e "const drivers=200000, interval=4, pktBytes=120, redisEntryBytes=120; const qps=drivers/interval; const mbps=qps*pktBytes*8/1e6; const ramMb=drivers*redisEntryBytes/1e6; console.log(\'GPS Write QPS:\',qps,\'req/s | Bang thong:\',mbps.toFixed(1),\'Mbps | RAM Redis GEO:\',ramMb.toFixed(1),\'MB\');"',
        expectedOutput:
          'GPS Write QPS: 50000 req/s | Bang thong: 48.0 Mbps | RAM Redis GEO: 24.0 MB',
        tip: 'Chỉ tốn 24 MB RAM cho vị trí nóng của 200.000 xe — đó là lý do Redis GEO là lựa chọn hoàn hảo!',
      },
      {
        title: 'Bước 2: Tự viết công thức Haversine lọc danh sách tài xế quanh Bitexco (Quận 1) trong bán kính 2 km',
        instruction:
          'Chạy đoạn script tính khoảng cách mặt cầu Trái Đất (Haversine) từ khách ở Bitexco `(10.7717, 106.7043)` tới 3 tài xế và sắp xếp gần nhất trước.',
        command:
          'node -e "const rad=d=>d*Math.PI/180; const dist=(a,b)=>{const R=6371,dLat=rad(b.lat-a.lat),dLng=rad(b.lng-a.lng);const x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLng/2)**2;return 2*R*Math.asin(Math.sqrt(x));}; const rider={lat:10.7717,lng:106.7043}; const drivers=[{id:\'d_A\',lat:10.7769,lng:106.7009},{id:\'d_B\',lat:10.7731,lng:106.7055},{id:\'d_C\',lat:10.8185,lng:106.6588}]; console.log(drivers.map(d=>({id:d.id,km:Number(dist(rider,d).toFixed(2))})).filter(x=>x.km<=2).sort((a,b)=>a.km-b.km));"',
        expectedOutput:
          '[ { id: \'d_B\', km: 0.2 }, { id: \'d_A\', km: 0.69 } ]',
        tip: 'Tài xế `d_C` đang ở sân bay Tân Sơn Nhất (~7.2 km) bị loại ngay ngoài bán kính 2 km!',
      },
      {
        title: 'Bước 3: Mô phỏng Distributed Lock (`SET NX`) & Safe Unlock chống 2 khách đặt trùng 1 xe',
        instruction:
          'Quan sát 2 khách An (`trip_991`) và Bình (`trip_992`) cùng tranh tài xế `d_102`, sau đó kiểm tra việc Bình KHÔNG thể xóa nhầm khóa của An (giống Lua Script trên Redis).',
        command:
          'node -e "const locks=new Map(); const acquire=(drv,trip)=>{if(locks.has(drv))return false;locks.set(drv,trip);return true;}; const safeUnlock=(drv,trip)=>{if(locks.get(drv)===trip){locks.delete(drv);return true;}return false;}; console.log(\'An khoa d_102:\',acquire(\'d_102\',\'trip_991\')); console.log(\'Binh khoa d_102:\',acquire(\'d_102\',\'trip_992\')); console.log(\'Binh co xoa nham khoa An:\',safeUnlock(\'d_102\',\'trip_992\')); console.log(\'An tu nha khoa:\',safeUnlock(\'d_102\',\'trip_991\'));"',
        expectedOutput:
          'An khoa d_102: true\nBinh khoa d_102: false\nBinh co xoa nham khoa An: false\nAn tu nha khoa: true',
        tip: 'Trong Redis Production, bước kiểm tra + xóa phải nằm trong 1 Lua Script để thực thi nguyên tử hoàn toàn.',
      },
      {
        title: 'Bước 4: Mô phỏng bộ lọc "Tài xế ma" (Ghost Drivers) bằng TTL 30 giây',
        instruction:
          'Chạy script kiểm tra danh sách ứng viên từ `GEOSEARCH` sau khi đối chiếu với thời điểm nhận GPS gần nhất (`TTL = 30s`). Tài xế nào quá 30 giây không báo tín hiệu bị loại ngay!',
        command:
          'node -e "const now=1000; const geoCandidates=[{id:\'d_1\',lastSeen:998},{id:\'d_ghost\',lastSeen:920},{id:\'d_3\',lastSeen:995}]; const active=geoCandidates.filter(d=>now-d.lastSeen<=30).map(d=>d.id); console.log(\'Ung vien hop le (da loc xe ma):\', active); console.log(\'Can ZREM khoi Redis GEO:\', geoCandidates.filter(d=>now-d.lastSeen>30).map(d=>d.id));"',
        expectedOutput:
          'Ung vien hop le (da loc xe ma): [ \'d_1\', \'d_3\' ]\nCan ZREM khoi Redis GEO: [ \'d_ghost\' ]',
        tip: 'Nhờ lọc trước khi gửi Offer, khách không bao giờ phải ngồi chờ 15 giây vô ích vì mời nhầm tài xế đã tắt máy!',
      },
      {
        title: 'Bước 5: Quan sát bài toán Adaptive Sampling tiết kiệm băng thông & pin điện thoại tài xế',
        instruction:
          'So sánh số gói tin GPS bắn lên server trong 1 tiếng giữa 2 chiến lược: bắn cứng mỗi 3 giây vs Adaptive Sampling (chạy 20 phút bắn 3s/lần, đứng chờ 40 phút bắn 30s/lần).',
        command:
          'node -e "const fixed=3600/3; const adaptive=(1200/3)+(2400/30); const saved=((1-adaptive/fixed)*100).toFixed(1); console.log(\'Co dinh (3s):\',fixed,\'goi/gio | Adaptive:\',adaptive,\'goi/gio | Tiet kiem:\',saved+\'%\');"',
        expectedOutput:
          'Co dinh (3s): 1200 goi/gio | Adaptive: 480 goi/gio | Tiet kiem: 60.0%',
        tip: 'Chỉ một thay đổi thông minh trên App tài xế giúp cắt ngay 60% số lần đánh thức sóng 4G và giảm tải tới 60% cho cụm Location Service!',
      },
    ],
    reflectionQuestions: [
      'Tại sao băng thông mạng của 50.000 gói GPS/giây chỉ tốn ~48 Mbps (rất nhỏ), nhưng một Database SQL truyền thống trên ổ đĩa vẫn bị sập nếu ghi trực tiếp toàn bộ vào đó?',
      'Nếu Worker Dispatch vừa chạy `SET lock:driver:B trip_1 NX EX 20` xong rồi bị đứng hình (GC pause) mất 25 giây, chuyện gì sẽ xảy ra nếu nó tỉnh dậy và chạy `DEL lock:driver:B` thay vì dùng Lua Script?',
      'Tại sao khi tài xế chạy qua hầm Thủ Thiêm bị mất sóng 4G trong 2 phút, hệ thống KHÔNG nên chỉ tính cước theo đường thẳng nối 2 điểm đầu và cuối hầm?',
      'Nếu bạn mở rộng ứng dụng gọi xe từ TP.HCM sang Hà Nội, Đà Nẵng và Cần Thơ, tại sao Sharding Redis theo thành phố lại vượt trội hoàn toàn so với Sharding theo `driver_id % 4`?',
    ],
  },
  quiz: [
    {
      id: 'm11-03-q1',
      kind: 'single',
      prompt:
        'Tại sao hệ thống gọi xe lưu tọa độ GPS trực tiếp của hàng trăm nghìn tài xế vào **Redis GEO (RAM)** thay vì cập nhật thẳng vào bảng PostgreSQL trên ổ đĩa?',
      options: [
        'PostgreSQL không hỗ trợ lưu tọa độ kinh độ/vĩ độ dạng số thập phân và không thể tính khoảng cách giữa hai điểm địa lý',
        'Tải ghi GPS cực cao và vị trí chỉ nóng vài giây — lưu RAM đạt độ trễ < 5ms, tránh nát I/O ổ đĩa',
        'Redis GEO tích hợp sẵn dữ liệu bản đồ đường một chiều và tình trạng kẹt xe thời gian thực miễn phí từ vệ tinh GPS',
        'PostgreSQL chỉ cho phép tối đa một nghìn lượt `UPDATE` mỗi phút trên cùng một bảng nên không thể lưu trạng thái tài xế',
      ],
      correctIndex: 1,
      explanation:
        'Dữ liệu GPS thời gian thực là dữ liệu "nóng, ghi cực dày, vòng đời ngắn" — lưu trong RAM (Redis GEO) chỉ tốn vài chục MB nhưng đạt độ trễ < 5ms; còn lịch sử hành trình và chuyến đi bền vững mới đẩy bất đồng bộ sang Kafka/S3 và ACID Trip DB.',
    },
    {
      id: 'm11-03-q2',
      kind: 'single',
      prompt: 'Cấu trúc không gian **Geohash** (bên dưới Redis GEO) giúp tìm tài xế trong bán kính 2 km nhanh vượt trội bằng cách nào?',
      options: [
        'Gửi tín hiệu thăm dò trực tiếp tới từng thiết bị tài xế trong thành phố rồi lọc theo độ trễ phản hồi mạng để ước lượng khoảng cách',
        'Mã hóa tọa độ 2D `(lat, lng)` thành khóa 1D bảo toàn lân cận trên Sorted Set, giảm quét O(N) xuống O(log N)',
        'Tự động loại bỏ khỏi bộ nhớ mọi tài xế đang di chuyển quá 40 km/h và chỉ giữ lại các xe đang dừng đỗ gần trục đường chính',
        'Phân chia toàn bộ thành phố thành các bảng SQL riêng theo từng phường xã rồi chạy tìm kiếm nhị phân theo địa chỉ IP của tài xế',
      ],
      correctIndex: 1,
      explanation:
        'Geohash ánh xạ không gian 2D xuống đường cong 1D (Z-order curve) sao cho các điểm gần nhau có chung tiền tố, giúp `GEOSEARCH` chỉ cần quét vài đoạn nhỏ trên Sorted Set thay vì toàn bộ 500.000 xe.',
    },
    {
      id: 'm11-03-q3',
      kind: 'incident',
      context:
        'Giờ tan tầm trời mưa tại Quận 1, khách An và khách Bình đứng sát nhau cùng bấm đặt xe trong cùng 10 mili-giây. Hai worker của Dispatch Service cùng gọi `GEOSEARCH`, cùng thấy Tài xế X đang đứng gần nhất và cùng bắn thông báo nhận cuốc tới Tài xế X — kết quả hệ thống tạo ra 2 chuyến trùng cho cùng 1 chiếc xe!',
      prompt: 'Cơ chế nào giải quyết triệt để lỗi Race Condition này?',
      options: [
        'Đặt Rate Limit toàn thành phố chỉ cho phép một yêu cầu đặt xe được xử lý mỗi giây để hai Worker Dispatch không bao giờ chạy song song',
        'Dùng khóa nguyên tử Redis `SET lock:driver:X trip_id NX EX 20` (kèm Lua Unlock) — chỉ 1 chuyến thắng khóa gửi Offer',
        'Tăng tần suất gửi tọa độ GPS của tài xế lên 10 lần/giây để `GEOSEARCH` phát hiện nhanh hơn khi tài xế vừa bắt đầu di chuyển đón khách',
        'Cho phép gửi đồng thời cả hai Offer rồi để ứng dụng trên điện thoại của tài xế tự hủy chuyến nào có giá cước thấp hơn sau khi nhận',
      ],
      correctIndex: 1,
      explanation:
        'Cờ `NX` của Redis thực thi nguyên tử trên đơn luồng, đảm bảo tại mỗi thời điểm tối đa 1 yêu cầu giữ quyền mời Tài xế X; cờ `EX 20` tự giải phóng nếu worker crash; còn Lua Script ngăn xóa nhầm khóa của người khác.',
    },
    {
      id: 'm11-03-q4',
      kind: 'incident',
      context:
        'Sau khi đưa ứng dụng gọi xe chạy thử nghiệm 1 tuần tại TP.HCM, đội vận hành phát hiện một lỗi kỳ lạ: vào lúc 11 giờ đêm, bản đồ vẫn hiện hàng nghìn tài xế ở Quận 1 và hệ thống liên tục gửi Offer cho họ nhưng không ai phản hồi (timeout 15 giây liên tục!). Kiểm tra lại thì những tài xế đó đã tắt điện thoại đi ngủ từ 9 giờ tối!',
      prompt: 'Nguyên nhân gốc rễ trong Redis GEO và cách khắc phục triệt để là gì?',
      options: [
        'Redis GEO không có TTL cho từng phần tử → cần khóa phụ `driver:alive:{id}` (TTL 30s) để lọc và job `ZREM` dọn',
        'Điện thoại tài xế tự động lưu đệm tọa độ cuối cùng vào bộ nhớ trong rồi tiếp tục gửi tín hiệu GPS ảo lên server dù đã tắt màn hình',
        'Bán kính tìm kiếm `BYRADIUS 2 km` quá hẹp khiến Redis trả về bản sao cache cũ trong bộ nhớ thay vì đọc dữ liệu vị trí mới nhất',
        'Do thiếu cờ `EXPIRE` trên toàn bộ key `drivers:hcm` nên Redis tự động giữ lại danh sách tài xế đã đăng xuất sang ngày hôm sau',
      ],
      correctIndex: 0,
      explanation:
        'Redis không có per-member TTL trong Sorted Set (`drivers:hcm`). Nếu không duy trì khóa sống `driver:alive:{id}` kèm TTL 30 giây và job dọn `ZREM`, tọa độ cũ của tài xế tắt máy sẽ ở lại mãi mãi thành "Ghost Drivers".',
    },
    {
      id: 'm11-03-q5',
      kind: 'single',
      prompt: 'Lý do kỹ thuật khiến Uber phát minh ra lưới lục giác **H3** thay vì dùng lưới hình vuông (Geohash) cho bài toán phân tích vùng và nhân giá giờ cao điểm (Surge Pricing) là gì?',
      options: [
        'Lưới lục giác H3 tiêu tốn dung lượng bộ nhớ RAM ít hơn gấp 100 lần so với Geohash vì không cần lưu tọa độ kinh độ và vĩ độ',
        'Tâm ô lục giác cách đều cả 6 ô hàng xóm (không bị lệch góc chéo √2 ≈ 1.41× như ô vuông), tính vùng & Surge chuẩn hơn',
        'Geohash hình vuông không hỗ trợ truy vấn phân cấp theo nhiều mức độ thu phóng và chỉ hoạt động chính xác quanh đường xích đạo',
        'Các thư viện bản đồ di động như Google Maps và Apple Maps chỉ hỗ trợ dựng lớp nhiệt cung–cầu (heatmap) dưới dạng đa giác lục giác',
      ],
      correctIndex: 1,
      explanation:
        'Ô vuông có 2 loại hàng xóm (4 cạnh gần và 4 góc chéo xa hơn 41%), gây méo khi tính lân cận và Surge Pricing; hình lục giác chỉ có 1 loại hàng xóm duy nhất với khoảng cách đồng đều tuyệt đối.',
    },
    {
      id: 'm11-03-q6',
      kind: 'single',
      prompt: 'Chiến lược **Sharding (Phân mảnh)** tự nhiên và hiệu quả nhất cho tầng Location & Matching của ứng dụng gọi xe hoạt động toàn quốc là gì?',
      options: [
        'Phân mảnh theo mã băm `driver_id % 8` trên toàn quốc để đảm bảo số lượng tài xế phân bổ đều tuyệt đối trên tất cả 8 máy chủ Redis',
        'Shard theo Khu vực địa lý / Thành phố (`hcm`, `hn`, `dn`) để tìm xe cục bộ trên 1 shard và cô lập sự cố',
        'Gom toàn bộ tài xế Đông Nam Á về một cụm Redis tập trung đặt tại Singapore để tối ưu các chuyến xe liên tỉnh xuyên biên giới',
        'Phân mảnh luân phiên theo giây đặt xe chẵn hoặc lẻ kết hợp nhân bản toàn bộ dữ liệu GPS sang tất cả các máy chủ trong cụm',
      ],
      correctIndex: 1,
      explanation:
        'Nếu shard theo `driver_id % 8`, mỗi lần tìm xe gần khách ở Quận 1 bạn phải hỏi cả 8 shard rồi gộp lại (Scatter-Gather cực tốn kém)! Shard theo Thành phố giúp truy vấn gọn trên đúng 1 cụm địa phương và cô lập hoàn toàn sự cố giữa các thành phố.',
    },
  ],
  interview: [
    {
      question:
        'Trong luồng mời tài xế nhận cuốc (Offer 15 giây), nếu máy chủ Dispatch vừa đặt khóa `SET lock:driver:B trip_1 NX EX 20` xong rồi bị crash (hoặc bị đứng GC pause 25 giây) — hệ thống tránh cả Deadlock lẫn việc xóa nhầm khóa của chuyến mới như thế nào?',
      answer:
        'Ta cần kết hợp ĐỦ 2 cơ chế: (1) **Chống Deadlock bằng TTL (`EX 20`)**: kể cả Dispatch server sập nguồn ngay sau khi lấy khóa, sau tối đa 20 giây Redis tự động xóa khóa để Tài xế B không bị khóa vĩnh viễn. (2) **Chống xóa nhầm khóa bằng Lua Script kiểm tra chủ sở hữu**: nếu Dispatch A bị GC pause 25 giây (khóa đã tự hết hạn ở giây 20 và Dispatch B đã giành khóa với giá trị `trip_2`), khi A tỉnh dậy giải phóng khóa, nó chạy Lua Script nguyên tử `if GET(key) == "trip_1" then DEL(key)` — vì giá trị hiện tại là `trip_2` nên lệnh không xóa nhầm khóa của B! Ngoài ra, bước chốt cuối cùng trong Trip DB luôn có kiểm tra ràng buộc (fencing token / unique active trip per driver).',
    },
    {
      question:
        'Tại sao trong giờ cao điểm trời mưa, hệ thống Grab/Uber lại cố tình giữ yêu cầu đặt xe khoảng 2–4 giây (Batch Matching) thay vì ghép ngay lập tức trong 50ms với tài xế gần nhất?',
      answer:
        'Ghép ngay lập tức (Greedy Nearest) chỉ tối ưu cục bộ cho 1 khách tại 1 thời điểm nhưng thường làm xấu đi kết quả của cả thành phố: xe A có thể bị gán chạy 6 phút đi đón khách 1 trong khi chỉ 1 giây sau khách 2 xuất hiện cách xe A đúng 30 giây! **Batch Matching** gom các yêu cầu và xe rảnh trong 1 cửa sổ ngắn 2–4 giây theo vùng H3, tính ma trận **ETA đường thật** qua Routing Engine rồi giải bài toán ghép cặp tối ưu toàn cục (Min-Cost Bipartite Matching). Đánh đổi thêm 2–3 giây chờ "Đang tìm tài xế" giúp giảm trung bình **15–25% thời gian xe tới đón thật sự** và giảm mạnh tỷ lệ tài xế hủy chuyến.',
    },
    {
      question:
        'Làm sao bạn lưu trữ lịch sử lộ trình GPS của 1 triệu chuyến xe mỗi ngày (mỗi chuyến trung bình 20 phút, gửi GPS mỗi 4 giây = 300 điểm) mà không làm phình to chi phí Database?',
      answer:
        '1 triệu chuyến × 300 điểm = **300 triệu điểm tọa độ/ngày** — tuyệt đối KHÔNG lưu từng dòng vào Redis (quá đắt RAM) hay PostgreSQL chính! Kiến trúc chuẩn: `Location Service` chỉ cập nhật **1 tọa độ mới nhất** vào Redis GEO để phục vụ tìm xe, đồng thời đẩy sự kiện GPS của các chuyến đang chạy vào **Kafka**. Một stream worker gom các điểm theo từng chuyến, chạy thuật toán lọc điểm thừa (Douglas-Peucker) và nén thành chuỗi **Google Encoded Polyline** (cả 300 điểm chỉ còn ~1–2 KB chữ thuần!) rồi lưu xuống **Object Storage (S3)** hoặc **Cassandra/ClickHouse** theo ngày — chi phí chỉ vài chục USD/tháng nhưng tra cứu khiếu nại và huấn luyện AI dự đoán kẹt xe cực kỳ nhanh!',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc End-to-End cho hệ thống "Đặt xe & Live Tracking" tại TP.HCM (150.000 tài xế)',
    brief: `Giả sử TP.HCM giờ cao điểm có **150.000 tài xế hoạt động đồng thời** (gửi GPS mỗi 4 giây) và **2.500 yêu cầu đặt xe/phút**.
Hãy trình bày thiết kế kỹ thuật đầy đủ 4 phần:
1) Tính nhẩm (Napkin Math) Write QPS GPS, băng thông, RAM Redis GEO + cơ chế diệt **"Tài xế ma" (Ghost Drivers)** và chiến lược Sharding khi mở rộng ra Hà Nội, Đà Nẵng.
2) Luồng Matching 4 bước: Lọc thô bán kính (kèm Expanding Radius khi vùng ven rỗng xe) → Xếp hạng ETA đường thật / Batch Matching → Khóa phân tán \`SET NX EX\` + Lua Unlock → Chốt ACID vào Trip DB.
3) Luồng Live Tracking 60fps qua Pub/Sub + WebSocket/SSE, tối ưu pin tài xế bằng **Adaptive Sampling** và cách xử lý khi xe đi vào hầm Thủ Thiêm mất sóng 2 phút.
4) Luồng lưu trữ lịch sử lộ trình (Kafka → Encoded Polyline → S3/ClickHouse) để giải quyết khiếu nại "tài xế đi đường vòng".`,
    rubric: [
      '25% Tính đúng Napkin Math (37.500 GPS/s, ~18–20 MB RAM) + Redis GEO kèm khóa `alive` TTL 30s + Sharding theo thành phố',
      '25% Luồng Matching chặt chẽ: Expanding Radius + ETA đường thật + `SET lock:driver NX EX 20` + Lua Script mở khóa an toàn + chốt Trip DB ACID',
      '25% Live Tracking qua Pub/Sub → WebSocket/SSE (Interpolation 60fps) + Adaptive Sampling tiết kiệm pin + Local Buffer + Map-Matching khi mất sóng trong hầm',
      '25% Tách sạch đường nóng (Redis) và đường lạnh lịch sử (Kafka + Encoded Polyline + S3/Time-series DB)',
    ],
    sampleSolution: `### 1) Napkin Math, Chống "Tài xế ma" & Sharding
- **Napkin Math:** \`150.000 / 4 = 37.500 GPS write/s\`; băng thông \`≈ 36 Mbps\`; RAM Redis GEO \`≈ 18 MB\` (cực nhẹ!).
- **Cập nhật & Diệt xe ma:** Mỗi gói GPS chạy \`GEOADD drivers:hcm lng lat d_id\` + \`SETEX driver:alive:{d_id} 30 1\`. Khi \`GEOSEARCH\` trả ứng viên, kiểm tra nhanh bằng \`MGET\` khóa \`alive\`; job nền mỗi phút \`ZREM\` các tài xế quá hạn 60s.
- **Sharding:** Chia cụm Redis GEO và Dispatch Service theo **Thành phố** (\`hcm\`, \`hn\`, \`dn\`) — truy vấn tìm xe chỉ đi vào đúng 1 shard địa phương và cô lập sự cố hoàn toàn.

### 2) Luồng Matching 4 bước
1. **Lọc thô & Mở rộng bán kính:** \`GEOSEARCH drivers:hcm BYRADIUS 2 km ASC COUNT 10\`. Nếu vùng ven trả 0 xe → tự động mở rộng \`4 km → 7 km\` và xét thêm xe **Back-to-Back** sắp trả khách trong bán kính 1.5 km.
2. **Xếp hạng ETA & Batch:** Gom yêu cầu trong cửa sổ 2–3 giây theo ô lục giác **H3**, gọi Routing Engine (OSRM) tính **ETA đường thật** và tối ưu tổng thời gian chờ toàn cục.
3. **Khóa chống đúp:** Trước khi bắn Offer 15 giây, chạy \`SET lock:driver:{id} trip_id NX EX 20\`. Nếu thất bại (\`nil\`) → chuyển ngay sang ứng viên kế tiếp. Nếu tài xế từ chối/timeout → dùng **Lua Script** kiểm tra đúng \`trip_id\` mới \`DEL\` khóa rồi mời xe thứ 2.
4. **Chốt ACID:** Khi tài xế bấm Nhận → mở transaction ghi \`Trip DB (status = MATCHED)\` với ràng buộc 1 tài xế chỉ có 1 chuyến active, đồng thời \`ZREM\` tài xế khỏi pool xe rảnh.

### 3) Live Tracking 60fps, Adaptive Sampling & Mất sóng trong hầm
- **Live Tracking:** Khi đang trong chuyến, \`Location Service\` đẩy tọa độ vào kênh Pub/Sub \`trip:{id}\` → WebSocket Gateway đẩy xuống App khách; client dùng **Interpolation + góc hướng \`heading\`** vẽ xe chạy mượt 60fps.
- **Adaptive Sampling:** Đang chở khách gửi mỗi 3–4s; đang chạy rảnh gửi mỗi 5–8s; đứng yên (\`< 15m\`) giảm xuống 25–30s qua kết nối giữ sẵn để tiết kiệm ~60% pin.
- **Mất sóng hầm Thủ Thiêm:** App tài xế đệm điểm GPS cục bộ vào SQLite rồi gửi bù theo lô khi có sóng lại; Backend chạy **Map-Matching (Snap-to-Road)** khớp đúng tuyến hầm để tính cước chuẩn xác.

### 4) Đường lạnh lưu lịch sử lộ trình
- \`Location Service\` đẩy song song sự kiện GPS của chuyến đang chạy vào **Kafka**.
- Stream Worker gom theo \`trip_id\`, lọc nhiễu và nén thành **Encoded Polyline** (~1.5 KB/chuyến) lưu xuống **S3 / ClickHouse** theo ngày, phục vụ tra cứu khiếu nại và bài toán dự đoán kẹt xe mà không tốn một byte RAM nào của Redis.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Nếu một khách đứng ở khu vực ngoại ô ít xe, gọi `GEOSEARCH` bán kính 2 km không thấy tài xế nào — nhưng lại có 1 tài xế đang chở khách khác sắp trả khách cách đó 300m trong 90 giây nữa. Bạn nâng cấp kiến trúc Matching thế nào để tận dụng nguồn xe đó?',
      expectedPoints:
        'Triển khai **Back-to-Back Dispatch (Ghép chuyến gối đầu)**: duy trì thêm 1 tập hợp Redis GEO thứ hai là `drivers:finishing:hcm` lưu tọa độ **điểm trả khách (drop-off)** của những tài xế đang có chuyến với thời gian còn lại (`remaining_ETA < 3 phút`). Khi mở rộng tìm kiếm hoặc giờ cao điểm thiếu xe rảnh, Dispatch truy vấn song song cả `drivers:available:hcm` và `drivers:finishing:hcm`, tính tổng ETA = `remaining_ETA_chuyến_cũ + ETA_từ_điểm_trả_tới_khách_mới` để xếp hạng công bằng và vẫn dùng chung khóa `lock:driver:{id}`!',
    },
    {
      role: 'Security Lead',
      question:
        'Làm sao ngăn chặn kẻ xấu dùng phần mềm Fake GPS nhảy tọa độ vào sảnh sân bay để tranh cuốc đường dài, VÀ làm sao bảo vệ quyền riêng tư để một kẻ lạ không thể dò tọa độ theo thời gian thực của bất kỳ tài xế hay khách hàng nào?',
      expectedPoints:
        '(1) **Chống Fake GPS**: kết hợp phát hiện Mock Location trên OS với kiểm tra vật lý phía server (**Impossible Travel**: vận tốc nhảy bất thường > 180 km/h, so chéo Cell-ID/Wi-Fi BSSID và kiểm tra quán tính gia tốc kế). (2) **Bảo vệ quyền riêng tư**: kênh Pub/Sub `trip:{id}` và WebSocket bắt buộc xác thực JWT kiểm tra đúng `rider_id` của chuyến đó mới cho subscribe; chỉ truyền tọa độ tài xế khi chuyến đang ở trạng thái `MATCHED / ON_TRIP`, và trên màn hình chờ đặt xe chỉ hiển thị vị trí ẩn danh đã làm tròn/làm mờ nhẹ (không bao giờ trả `driver_id`, biển số hay số điện thoại thật trước khi khớp chuyến!).',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Chuyện gì xảy ra nếu cụm Redis GEO của TP.HCM đột ngột mất điện và khởi động lại với RAM trắng tinh lúc 18h00 giờ tan tầm? Hệ thống của bạn mất bao lâu để phục hồi mà không làm mất các chuyến đang chạy?',
      expectedPoints:
        'Đây chính là vẻ đẹp của việc tách tầng Nóng–Lạnh! (1) **Các chuyến đang chạy KHÔNG BỊ MẤT**: toàn bộ hợp đồng chuyến đi, cước phí và trạng thái nằm bền vững trong **Trip DB (PostgreSQL ACID)**. (2) **Tự phục hồi Redis GEO trong đúng 4 giây**: không cần khôi phục bản backup RDB/AOF cũ (dữ liệu GPS cũ vài phút trước đã vô nghĩa!), chỉ cần cụm Redis dự phòng/mới khởi động lên, trong vòng **4 giây kế tiếp**, 150.000 app tài xế đang mở ngoài đường tự động bắn gói GPS mới và **tự điền đầy lại 100% vị trí nóng** cho Redis GEO! Ta chỉ cần bật Failover tự động (Redis Sentinel / Cluster) và Rate Limit khéo để đợt reconnect không gây bão kết nối lên Location Service.',
    },
  ],
};

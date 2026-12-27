import type { Lesson } from '../../types';

export const m7_05_redis_cache: Lesson = {
  slug: 'm7-05-redis-cache',
  module: 7,
  order: 5,
  code: '7.5',
  title: 'Lớp cache phía server (Redis)',
  subtitle:
    'Làm chủ bộ nhớ đệm in-memory siêu tốc: Cache-Aside, Write-Through, Write-Behind; chiến lược TTL & Cache Invalidation; và cách hóa giải 3 thảm họa Cache Stampede, Penetration, Avalanche.',
  minutes: 22,
  level: 'intermediate',
  simulator: 'cache-sim',
  practicalGoal: {
    goal: 'Thiết kế và triển khai lớp Redis Cache đúng chuẩn Production để giảm 90–99% tải đọc lên Database, chọn đúng chiến lược cập nhật không lệch dữ liệu và phòng thủ trọn vẹn 3 thảm họa Stampede, Penetration, Avalanche.',
    applications: [
      {
        situation: 'Trang chi tiết sản phẩm hoặc trang chủ sàn TMĐT (Shopee/Tiki) đón 20.000 lượt đọc/giây khiến PostgreSQL chạm ngưỡng 100% CPU',
        howYouUseIt: 'Dựng lớp Redis Cache-Aside với TTL + Random Jitter để phục vụ 99% lượt đọc trong ~0.5 ms và chỉ gọi Database khi thực sự MISS.',
      },
      {
        situation: 'Bot tấn công quét hàng trăm nghìn ID không tồn tại (`/product/-999`) xuyên thẳng qua cache làm treo Database',
        howYouUseIt: 'Chặn đứng Cache Penetration bằng validate định dạng ID sớm, lưu Negative Cache (`__NULL__` TTL ngắn 60s) hoặc đặt Bloom Filter trước Redis.',
      },
      {
        situation: 'Redis đầy RAM đột ngột báo lỗi `OOM command not allowed` khiến toàn bộ tính năng đăng nhập bị sập dây chuyền',
        howYouUseIt: 'Tách riêng cụm Redis Cache (bật `maxmemory` + `allkeys-lfu`) tách biệt hoàn toàn khỏi cụm Redis lưu Session/Queue.',
      },
    ],
    usedBy: ['Backend Developer', 'Database Engineer', 'System Architect', 'DevOps / SRE'],
  },
  outcomes: [
    'Giải thích từ nguyên lý gốc vì sao Redis trên RAM + mô hình đơn luồng I/O Multiplexing nhanh gấp 50–100 lần truy vấn ổ đĩa Database',
    'Chọn đúng và triển khai chuẩn 3 chiến lược caching phía server: Cache-Aside, Write-Through và Write-Behind',
    'Thiết kế TTL, cơ chế Cache Invalidation (`Update DB → DEL Redis`) và chính sách đuổi bộ nhớ (`allkeys-lru` / `allkeys-lfu`) an toàn',
    'Nhận diện và hóa giải triệt để 3 thảm họa kinh điển trên production: Cache Stampede, Cache Penetration và Cache Avalanche (kèm Hot Key / Big Key)',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client (10k req/s)', sublabel: 'Xem sản phẩm hot', x: 115, y: 220 },
    { id: 'attacker', kind: 'attacker', label: 'Bot Quét ID Rác', sublabel: 'GET /product/-999', x: 115, y: 360 },
    { id: 'l1', kind: 'cache', label: 'L1 Local / Bloom', sublabel: 'Chặn Penetration & Hot Key', x: 385, y: 95 },
    { id: 'api', kind: 'server', label: 'API Server', sublabel: 'Cache-Aside + Lock NX', x: 385, y: 230 },
    { id: 'redis', kind: 'cache', label: 'Redis Cache (RAM)', sublabel: 'Độ trễ ~0.5 ms · TTL+Jitter', x: 695, y: 115 },
    { id: 'db', kind: 'db', label: 'Database (SSD)', sublabel: 'Source of Truth · ~40 ms', x: 695, y: 350 },
  ],
  edges: [
    { from: 'client', to: 'api', label: 'GET /product/16' },
    { from: 'attacker', to: 'api', label: 'Quét ID ảo', dashed: true },
    { from: 'api', to: 'l1', label: 'Check Bloom / L1 (0.05 ms)', dashed: true },
    { from: 'api', to: 'redis', label: '1. Tra RAM (~0.5 ms)' },
    { from: 'api', to: 'db', label: '2. Chỉ gọi khi MISS (~40 ms)' },
  ],
  steps: [
    {
      title: 'Vấn đề: 10.000 khách cùng xem 1 sản phẩm khiến Database cháy 100% CPU!',
      shortTitle: 'Nghẽn ổ đĩa DB',
      phase: 'problem',
      body: 'Database quan hệ (PostgreSQL/MySQL) phải đọc dữ liệu trên ổ đĩa SSD, phân tích câu lệnh SQL và thực hiện phép `JOIN` nhiều bảng — mỗi truy vấn mất khoảng 20–80 ms. Khi 10.000 người/giây cùng đọc đúng 1 trang `iphone-16`, số kết nối chạm trần và Database lập tức sập toàn bộ!',
      visibleNodes: ['client', 'api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: '10.000 req/s xem iPhone 16' },
        { from: 'api', to: 'db', type: 'request', label: '10.000 lệnh SELECT JOIN/s!' },
        { from: 'db', to: 'api', type: 'error', label: 'CPU 100% · Too many connections' },
      ],
      metrics: { 'Độ trễ DB': '~40–80 ms (nghẽn → timeout)', 'Tỉ lệ Đọc/Ghi': 'Thường 95% Đọc : 5% Ghi' },
    },
    {
      title: 'Bước 1: Đặt Redis (RAM) theo mẫu Cache-Aside — Lần đầu bị MISS',
      shortTitle: 'Cache-Aside',
      phase: 'setup',
      body: 'Ta gắn **Redis** vào giữa API và Database theo chiến lược phổ biến nhất: **Cache-Aside (Lazy Loading)**. Khi khách đầu tiên hỏi `product:16`, API tra Redis trước và gặp **MISS** (chưa có trong RAM). Lúc này API mới đọc từ DB đúng 1 lần rồi lưu kết quả vào Redis kèm hạn sử dụng **`TTL = 300s`**.',
      callouts: [
        {
          kind: 'good',
          title: 'Chỉ nạp những gì thực sự có người đọc!',
          text: 'Cửa hàng có 10 triệu sản phẩm nhưng 90% lượt xem rơi vào top 5.000 món hot — Cache-Aside giúp tiết kiệm RAM tối đa.',
        },
      ],
      visibleNodes: ['client', 'api', 'redis', 'db'],
      highlight: ['api', 'redis', 'db'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'Khách #1: GET /product/16' },
        { from: 'api', to: 'redis', type: 'request', label: 'GET product:16 → MISS' },
        { from: 'api', to: 'db', type: 'request', label: 'SELECT từ DB (đúng 1 lần)' },
        { from: 'api', to: 'redis', type: 'event', label: 'SET product:16 {...} EX 300' },
      ],
      metrics: { 'Khách #1 (MISS)': '~42 ms (nạp sẵn vào RAM)', 'Hạn sử dụng': 'TTL = 300 giây' },
    },
    {
      title: 'Bước 2: 9.999 khách tiếp theo đều Cache HIT siêu tốc trong ~0.5 ms!',
      shortTitle: 'HIT ~0.5 ms',
      phase: 'solution',
      body: 'Ngay từ khách thứ 2 trở đi, API hỏi Redis `GET product:16` và nhận ngay kết quả **HIT** từ RAM chỉ trong **~0.5 mili-giây** (nhanh gấp 80–100 lần đọc đĩa!). Database phía sau gần như rảnh rỗi hoàn toàn, giảm tới 99% lưu lượng truy vấn đọc!',
      visibleNodes: ['client', 'api', 'redis', 'db'],
      highlight: ['redis'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: '9.999 khách tiếp theo' },
        { from: 'api', to: 'redis', type: 'response', label: 'HIT ~0.5 ms từ RAM!' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK (DB rảnh tay 99%!)' },
      ],
      metrics: { 'Tốc độ Redis HIT': '~0.5 ms', 'Tải đọc xuống DB': 'Giảm tới 99%' },
    },
    {
      title: 'Bước 3: Khi chủ shop đổi giá — Quy tắc vàng "Update DB trước, DEL Redis sau"',
      shortTitle: 'Cập nhật & DEL',
      phase: 'solution',
      body: 'Nếu chủ shop vừa giảm giá iPhone từ 25 triệu xuống 20 triệu, làm sao tránh khách xem nhầm giá cũ (Stale Data)? Với Cache-Aside, quy trình chuẩn là **cập nhật Database trước** (đảm bảo Source of Truth đúng), sau đó chạy **`DEL product:16`** xóa bản cũ trên Redis để lần đọc tới tự nạp giá mới nhất.',
      callouts: [
        {
          kind: 'key',
          title: 'Tại sao nên DEL thay vì tự SET đè giá mới lên Redis?',
          text: 'Nếu 2 request sửa giá chạy song song (A ghi DB trước, B ghi DB sau, nhưng mạng làm A ghi Redis đè lên B), Redis sẽ lưu vĩnh viễn giá sai cho tới hết TTL! Xóa (`DEL`) đơn giản và an toàn hơn nhiều.',
        },
      ],
      visibleNodes: ['api', 'redis', 'db'],
      highlight: ['db', 'redis'],
      packets: [
        { from: 'api', to: 'db', type: 'request', label: '1. UPDATE price = 20tr (DB)' },
        { from: 'api', to: 'redis', type: 'error', label: '2. DEL product:16 (Invalidate)' },
      ],
      metrics: { 'Thứ tự chuẩn': 'Update DB → DEL Redis', 'Lưới an toàn': 'Luôn đặt TTL hữu hạn' },
    },
    {
      title: 'Thảm họa #1: Cache Stampede (Đàn trâu phá chuồng) khi Hot Key hết hạn!',
      shortTitle: 'Thảm họa #1',
      phase: 'problem',
      body: 'Đúng giây thứ 300, key siêu hot `flashsale:home` vừa hết hạn TTL và biến mất khỏi Redis! Ngay trong tích tắc 1 mili-giây đó, **5.000 request đang đổ tới đồng thời cùng bị MISS** và tất cả 5.000 request cùng lao thẳng xuống đánh sập Database để tính lại đúng 1 kết quả giống hệt nhau!',
      callouts: [
        {
          kind: 'changed',
          title: 'Stampede khác gì quá tải thông thường?',
          text: 'Database bình thường chỉ gánh 50 query/giây, bỗng chốc bị dội 5.000 query nặng y hệt nhau chỉ vì ĐÚNG 1 hot key vừa hết hạn!',
        },
      ],
      visibleNodes: ['client', 'api', 'redis', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'api', to: 'redis', type: 'error', label: '5.000 req cùng MISS 1 key hot!' },
        { from: 'api', to: 'db', type: 'error', label: '5.000 query giống hệt đánh sập DB!' },
      ],
      metrics: { 'Nguyên nhân': '1 Hot Key vừa hết hạn TTL', 'Hậu quả': 'Bão query lặp đánh sập DB' },
    },
    {
      title: 'Hóa giải Stampede: Khóa nguyên tử (`SET lock NX PX`) hoặc Làm mới sớm',
      shortTitle: 'Trị Stampede',
      phase: 'solution',
      body: 'Khi gặp MISS, các API Server cùng chạy lệnh khóa nguyên tử `SET lock:product:16 1 NX PX 3000`. Chỉ **DUY NHẤT 1 request** lấy được khóa (`OK`) mới được phép xuống DB đọc và nạp lại Redis; 4.999 request còn lại chờ 50 ms rồi đọc lại từ Redis (hoặc dùng worker chạy ngầm gia hạn trước khi key kịp hết hạn!).',
      visibleNodes: ['client', 'api', 'redis', 'db'],
      highlight: ['api', 'redis'],
      packets: [
        { from: 'api', to: 'redis', type: 'syn', label: '1 req thắng khóa NX PX 3000' },
        { from: 'api', to: 'db', type: 'request', label: 'Chỉ 1 query duy nhất xuống DB!' },
        { from: 'api', to: 'redis', type: 'event', label: 'Nạp lại cache → 4.999 req đọc HIT' },
      ],
      metrics: { 'Query xuống DB': '5.000 → chỉ còn 1!', 'Kỹ thuật bổ trợ': 'Singleflight / Early Refresh' },
    },
    {
      title: 'Thảm họa #2: Cache Penetration — Bot quét ID không tồn tại xuyên thủng Cache!',
      shortTitle: 'Thảm họa #2',
      phase: 'problem',
      body: 'Kẻ tấn công gửi hàng chục nghìn request hỏi các mã không hề tồn tại như `/product/-999` hay `/product/abc-xyz`. Vì không có trong Redis lẫn DB nên bình thường ta chẳng lưu gì vào Redis — kết quả 100% traffic rác xuyên thẳng xuống cày nát Database! Cách trị: chặn từ cửa bằng **Bloom Filter** kết hợp lưu **Null Cache ngắn hạn (`__NULL__` TTL 60s)**.',
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng nghĩ chỉ ID hợp lệ mới vào được API!',
          text: 'Luôn kiểm tra định dạng ID (số nguyên dương / UUID hợp lệ) ngay tầng API trước khi thèm hỏi Redis hay Database.',
        },
      ],
      visibleNodes: ['attacker', 'l1', 'api', 'redis', 'db'],
      highlight: ['attacker', 'l1', 'redis'],
      packets: [
        { from: 'attacker', to: 'api', type: 'error', label: 'GET /product/-999 (10k req/s)' },
        { from: 'api', to: 'l1', type: 'event', label: 'Bloom Filter báo: Chắc chắn KHÔNG có!' },
        { from: 'api', to: 'attacker', type: 'response', label: '404 ngay tại cửa (0 query DB!)' },
      ],
      metrics: { 'Lớp chặn #1': 'Validate ID + Bloom Filter', 'Lớp chặn #2': 'Cache "__NULL__" TTL 60s' },
    },
    {
      title: 'Thảm họa #3: Cache Avalanche — Hàng vạn key cùng hết hạn một lúc!',
      shortTitle: 'Thảm họa #3',
      phase: 'problem',
      body: 'Lúc 00:00, hệ thống nạp sẵn 50.000 sản phẩm vào Redis với cùng hạn sử dụng `TTL = 3600s`. Đúng 01:00:00, toàn bộ 50.000 key đồng loạt bốc hơi tạo ra trận **Tuyết lở (Avalanche)** đổ ập xuống Database! Cách hóa giải cực đơn giản nhưng hiệu quả tuyệt đối: cộng thêm **Random Jitter** vào TTL (VD: `3600 + random(0..600s)`).',
      callouts: [
        {
          kind: 'key',
          title: 'Công thức chống tuyết lở 1 dòng code',
          text: 'Không bao giờ đặt TTL cố định cứng cho hàng loạt key cùng lúc! Luôn cộng thêm khoảng ngẫu nhiên ±10–20% (Jitter) để dàn đều thời điểm hết hạn.',
        },
      ],
      visibleNodes: ['client', 'api', 'redis', 'db'],
      highlight: ['redis'],
      packets: [
        { from: 'api', to: 'redis', type: 'event', label: 'TTL = 3600 + random(0..600s)' },
        { from: 'api', to: 'redis', type: 'response', label: 'Key hết hạn rải rác → DB êm ru!' },
      ],
      metrics: { 'Chống Avalanche': 'TTL + Random Jitter', 'Dự phòng sập node': 'Redis Sentinel / Cluster HA' },
    },
    {
      title: 'Tổng kết: Redis bảo vệ Database — nhưng phải tách cụm & bật Eviction Policy!',
      shortTitle: 'Redis & RAM',
      phase: 'recap',
      body: 'Luôn khắc cốt ghi tâm: **Database là nguồn chân lý (Source of Truth), Redis Cache chỉ là bản sao tạm có thể mất bất cứ lúc nào**. Luôn tách cụm Redis Cache (bật `maxmemory` + chính sách đuổi `allkeys-lru` / `allkeys-lfu`) tách biệt với Redis lưu Session, và đặt thêm **Local L1 Cache (2 giây)** trên App Server để chống Hot Key quá tải 1 nhân CPU Redis!',
      callouts: [
        {
          kind: 'good',
          title: 'Thực hành trực quan ngay ở Tab ④',
          text: 'Mở **Cache Simulator** ở Tab ④ để tự tay bấm mô phỏng tỉ lệ Cache HIT, hết hạn TTL và quan sát cách tải Database thay đổi tức thì!',
        },
      ],
      visibleNodes: ['client', 'l1', 'api', 'redis', 'db'],
      highlight: ['l1', 'redis'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'Traffic 30k req/s giờ cao điểm' },
        { from: 'api', to: 'l1', type: 'response', label: 'Hot key HIT L1 (0.05 ms)' },
        { from: 'api', to: 'redis', type: 'response', label: 'Còn lại HIT Redis (0.5 ms)' },
      ],
      metrics: { 'Eviction Policy': 'allkeys-lru / allkeys-lfu', 'Simulator': 'Cache Simulator ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Phil Karlton từng nói câu kinh điển trong giới kỹ sư phần mềm: *"Trong Khoa học máy tính chỉ có 2 việc khó: đặt tên biến và xóa Cache (Cache Invalidation)"*. Hiểu sâu **Redis** và các mẫu caching phía server giúp hệ thống của bạn chịu tải gấp 50–100 lần mà không phải chi hàng tỷ đồng nâng cấp Database, đồng thời tránh những cú sập bất ngờ vào đúng giờ vàng khuyến mãi.',
    beginnerAnalogy: {
      headline: 'Redis giống "cuốn sổ tay mở sẵn trên mặt bàn", còn Database giống "kho hồ sơ khóa kín dưới tầng hầm"!',
      story:
        '- Mỗi lần khách hỏi giá một món hàng, nếu nhân viên phải cầm chìa khóa chạy xuống tầng hầm mở tủ sắt (**Database trên ổ đĩa SSD**) tìm hồ sơ rồi chạy lên thì mất 5 phút — 100 khách hỏi cùng lúc là nhân viên xỉu ngay!\n- Vì vậy, bạn đặt một cuốn sổ tay ghi sẵn giá các món bán chạy ngay trên mặt bàn (**Redis trong RAM**): khách hỏi là liếc mắt đọc ngay trong 1 giây (**Cache HIT**).\n- Món nào chưa có trong sổ (**Cache MISS**), bạn mới chịu khó xuống hầm tìm đúng 1 lần rồi ghi vào sổ kèm hạn tin cậy *"chỉ dùng trong 5 phút"* (**TTL**).\n- Còn 3 thảm họa kinh điển?\n  - **Cache Stampede**: Tờ ghi giá iPhone vừa hết hạn bị xé bỏ → đúng tích tắc đó 50 nhân viên thấy trống nên cả 50 người cùng chen nhau chạy xuống tầng hầm tìm đúng 1 tờ hồ sơ iPhone!\n  - **Cache Penetration**: Kẻ phá rối liên tục hỏi mua *"rồng 3 đầu mã -999"* vốn không hề tồn tại → nhân viên lật sổ không thấy lại phải chạy xuống hầm tìm vô ích hàng nghìn lần!\n  - **Cache Avalanche**: Tất cả 1.000 tờ ghi chú trên bàn đều hẹn giờ tự hủy đúng 12:00 trưa → cả cửa hàng tê liệt cùng một giây!',
      mapping: [
        { realLife: 'Cuốn sổ tay nhỏ mở sẵn ngay trước mặt', techConcept: 'Redis In-Memory Cache', meaning: 'Lưu dữ liệu nóng ngay trên RAM cho tốc độ phản hồi ~0.5 ms.' },
        { realLife: 'Kho hồ sơ khóa kín, bền vững nhưng lấy chậm dưới hầm', techConcept: 'Database (PostgreSQL / MySQL)', meaning: 'Nguồn lưu trữ chân lý (Source of Truth) an toàn trên ổ đĩa SSD.' },
        { realLife: '50 nhân viên cùng chen nhau xuống hầm tìm đúng 1 hồ sơ vừa hết hạn', techConcept: 'Cache Stampede (Thundering Herd)', meaning: 'Hàng nghìn request MISS đồng thời 1 hot key đánh sập DB.' },
        { realLife: 'Ghi sẵn vào sổ "món này không có bán!" trong 1 phút hoặc dán bảng danh mục', techConcept: 'Negative Caching + Bloom Filter', meaning: 'Chặn đứng tấn công Cache Penetration hỏi ID không tồn tại.' },
        { realLife: 'Hẹn giờ xóa từng tờ lệch nhau ngẫu nhiên 5–7 phút thay vì cùng 12:00', techConcept: 'TTL + Random Jitter', meaning: 'Dàn đều thời điểm hết hạn để triệt tiêu thảm họa tuyết lở Cache Avalanche.' },
      ],
    },
    sections: [
      {
        heading: '1. Vì sao Redis nhanh gấp 50–100 lần Database quan hệ truyền thống?',
        paragraphs: [
          'Nhiều người lầm tưởng Redis nhanh chỉ nhờ lưu dữ liệu trên RAM thay vì ổ đĩa SSD. Trên thực tế, tốc độ ~100.000 lệnh/giây trên 1 lõi CPU của Redis đến từ **bộ ba thiết kế kỹ thuật kết hợp chặt chẽ**:',
          'Thứ nhất, **truy cập trực tiếp bộ nhớ RAM** tính bằng nanô-giây thay vì mili-giây đọc đĩa và phân tích câu lệnh SQL/JOIN phức tạp. Thứ hai, luồng thực thi lệnh cốt lõi của Redis chạy **Đơn luồng (Single-Threaded) kết hợp I/O Multiplexing (`epoll`/`kqueue`)**: không tốn chi phí chuyển đổi ngữ cảnh (context switch) giữa các thread và không bao giờ phải tranh chấp khóa (thread lock).',
          'Thứ ba, Redis cung cấp sẵn các **cấu trúc dữ liệu tối ưu ở tầng C** (String, Hash, List, Set, Sorted Set, Bitmap, HyperLogLog) giúp xử lý các bài toán đếm, bảng xếp hạng hay giỏ hàng chỉ bằng 1 lệnh O(1) hoặc O(log N) gọn nhẹ.',
        ],
      },
      {
        heading: '2. So sánh 3 chiến lược Caching phía Server: Cache-Aside, Write-Through & Write-Behind',
        paragraphs: [
          'Không có một chiến lược cache nào đúng cho mọi bài toán. Tùy vào tỉ lệ Đọc/Ghi và mức độ chấp nhận sai lệch dữ liệu (Consistency vs Performance), kỹ sư hệ thống sẽ chọn một trong ba mẫu kiến trúc chuẩn sau:',
        ],
        table: {
          headers: ['Chiến lược', 'Luồng hoạt động', 'Ưu điểm nổi bật', 'Nhược điểm & Lưu ý thực tế'],
          rows: [
            ['**Cache-Aside** *(Lazy Loading)*', 'Đọc: Hỏi Redis → MISS thì đọc DB → ghi Redis. Ghi: Update DB → `DEL` Redis.', 'Chỉ tốn RAM cho dữ liệu thực sự có người đọc; Redis chết app vẫn fallback đọc DB được.', 'Lần đọc đầu bị MISS chậm; có cửa sổ cực nhỏ (vài ms) dễ gặp dữ liệu cũ nếu không xử lý kỹ.'],
            ['**Write-Through**', 'Khi ghi: App (hoặc tầng cache) ghi đồng bộ vào **cả Redis lẫn DB** rồi mới trả OK.', 'Cache luôn mới nhất (hầu như không bị Stale Data); đọc ngay sau khi ghi luôn HIT.', 'Tăng độ trễ thao tác ghi (chờ 2 nơi); lãng phí RAM cho dữ liệu vừa ghi nhưng không ai đọc lại.'],
            ['**Write-Behind** *(Write-Back)*', 'Khi ghi: Chỉ ghi vào Redis rồi trả OK ngay! Worker nền gom theo lô xả dần xuống DB.', 'Tốc độ ghi cực khủng (lý tưởng cho đếm lượt xem, thả tim, điểm game sự kiện Tết).', '**Rủi ro mất dữ liệu** nếu Redis mất điện trước khi xả xuống DB! Tuyệt đối cấm dùng cho chuyển tiền.'],
          ],
        },
      },
      {
        heading: '3. Nghệ thuật Cache Invalidation: Update DB trước, DEL Redis sau',
        paragraphs: [
          'Khi bản ghi sản phẩm bị thay đổi, vì sao đa số hệ thống Production chọn **`Update DB → DEL Redis`** thay vì `DEL Redis → Update DB` hay `Update DB → SET Redis`?',
          'Xét 2 lỗi kinh điển: Nếu bạn **`DEL Redis` trước rồi mới `Update DB`**, ngay trong khoảng trống 10 ms DB đang chạy lệnh `UPDATE`, một request đọc khác bị MISS sẽ đọc nhầm giá cũ từ DB và ghi ngược lại vào Redis → giá cũ nằm lỳ cho tới khi hết TTL! Còn nếu bạn **`Update DB` rồi tự `SET` giá mới đè lên Redis**, khi 2 request ghi A (giá 100k) và B (giá 80k) chạy song song, rất dễ xảy ra tình huống B xong DB sau (DB = 80k) nhưng mạng chậm khiến A xong Redis sau (Redis = 100k) → lệch vĩnh viễn!',
          'Do đó **`Update DB → DEL Redis`** kết hợp **TTL hữu hạn** làm lưới an toàn cuối cùng là lựa chọn cân bằng, ít lỗi nhất. Với dữ liệu siêu nhạy cảm nhất quán, đội lớn còn dùng **CDC (Debezium đọc Binlog DB)** để xóa/cập nhật Redis theo đúng thứ tự tuần tự của Database.',
        ],
      },
      {
        heading: '4. Phòng thủ trọn bộ 3 thảm họa bằng Code Production & Cấu hình `redis.conf`',
        paragraphs: [
          'Đoạn mã TypeScript kết hợp cấu hình `redis.conf` dưới đây minh họa chuẩn mực cách một kỹ sư Senior bảo vệ đồng thời cả Redis lẫn Database trước **Penetration** (`__NULL__` + validate ID), **Stampede** (`SET lock NX PX` nguyên tử) và **Avalanche** (`TTL + Random Jitter`):',
        ],
        code: {
          language: 'typescript',
          caption: 'getProductSafe.ts + redis.conf — Phòng thủ đồng thời 3 thảm họa Cache',
          content: `// --- Phần A: Hàm đọc Cache-Aside chuẩn Production ---
async function getProductSafe(id: string) {
  if (!/^[0-9]{1,12}$/.test(id)) return null; // Chặn rác ngay từ định dạng ID

  const key = \`product:\${id}\`;
  const cached = await redis.get(key);

  // 1. HIT (bao gồm cả marker "__NULL__" chặn Cache Penetration)
  if (cached !== null) {
    return cached === '__NULL__' ? null : JSON.parse(cached);
  }

  // 2. Chống Cache Stampede: Chỉ 1 request giành được khóa nguyên tử NX + PX
  const lockKey = \`lock:\${key}\`;
  const token = crypto.randomUUID();
  const gotLock = await redis.set(lockKey, token, 'PX', 3000, 'NX');

  if (!gotLock) {
    await sleep(40 + Math.floor(Math.random() * 30)); // Chờ ngắn có jitter rồi đọc lại
    return getProductSafe(id);
  }

  try {
    const product = await db.products.findById(id);
    // 3. Chống Cache Avalanche: TTL cơ sở 300s + Random Jitter (0..60s)
    const ttl = product ? 300 + Math.floor(Math.random() * 60) : 60;
    await redis.set(key, product ? JSON.stringify(product) : '__NULL__', 'EX', ttl);
    return product;
  } finally {
    // Chỉ xóa đúng khóa do chính mình tạo (tránh xóa nhầm khóa người khác nếu quá 3s)
    const luaUnlock = 'if redis.call("get",KEYS[1])==ARGV[1] then return redis.call("del",KEYS[1]) else return 0 end';
    await redis.eval(luaUnlock, 1, lockKey, token);
  }
}

// --- Phần B: Cấu hình redis.conf tối quan trọng cho cụm Redis Cache ---
// maxmemory 4gb                  # Luôn đặt trần RAM (~70% RAM máy)
// maxmemory-policy allkeys-lfu   # Đuổi key ít được hỏi nhất khi đầy RAM (không báo OOM!)
// lazyfree-lazy-eviction yes     # Giải phóng bộ nhớ ngầm không chặn Main Thread`,
        },
      },
      {
        heading: '5. Big Key, Hot Key & Nguyên tắc tách cụm Redis Cache khỏi Session',
        paragraphs: [
          'Do luồng xử lý lệnh của Redis là đơn luồng, có hai "sát thủ thầm lặng" thường xuyên đánh gục hệ thống đang chạy ngon lành: **Big Key** (một key chứa cục JSON 10 MB hoặc Hash có hàng triệu phần tử — chỉ 1 lệnh đọc/xóa `DEL` tốn 50 ms làm treo đứng toàn bộ các lệnh khác) và **Hot Key** (1 sản phẩm Flash Sale iPhone nhận 250.000 `GET`/giây vượt trần băng thông mạng và 1 lõi CPU của đúng 1 shard Redis).',
          'Để trị Big Key: giữ mỗi value dưới 100 KB, chia nhỏ danh sách lớn và luôn dùng lệnh **`UNLINK`** (giải phóng RAM ở background thread) thay cho `DEL`. Để trị Hot Key: đặt thêm tầng **L1 Local In-Process Cache** cực ngắn (2–5 giây, VD dùng LRU Cache ngay trên RAM của từng App Server Node.js/Go) — nhờ vậy 30.000 req/s được hấp thụ ngay tại App Server mà chỉ cần vài chục lệnh hỏi Redis mỗi giây!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Big Key & Hot Key làm nghẽn cổ chai đơn luồng của Redis',
        scenario: 'Một key chứa mảng JSON khổng lồ nặng 15 MB (`Big Key`), hoặc 1 key duy nhất của sự kiện săn vé concert nhận 200.000 `GET`/giây đổ dồn vào đúng 1 shard Redis (`Hot Key`).',
        impact: 'Luồng xử lý chính của Redis bị bão hòa 100% CPU hoặc bị treo hàng trăm mili-giây khi chạy `DEL`/serialize, làm tăng độ trễ toàn bộ hệ thống!',
        mitigation: 'Giới hạn value < 100 KB, dùng `UNLINK` và `HSCAN` thay cho `DEL`/`KEYS *`; với Hot Key thì bật **L1 Local Cache (2–5 giây)** trong RAM của từng App Server hoặc nhân bản key thành nhiều bản sao (`hot:1#0..#9`).',
      },
      {
        title: 'Race Condition khi vừa đọc MISS vừa cập nhật DB & Cache',
        scenario: 'Request Đọc bị MISS đọc được giá cũ `100k` từ DB rồi bị chậm mạng; trong lúc đó Request Ghi cập nhật DB thành `80k` và chạy `DEL cache`; sau đó Request Đọc kia mới tỉnh dậy ghi đè giá cũ `100k` ngược vào Redis!',
        impact: 'Redis giữ giá sai `100k` cho tới tận khi hết TTL dù Database đã là `80k`.',
        mitigation: 'Luôn đặt TTL hữu hạn làm lưới an toàn; với dữ liệu nhạy cảm cao dùng kỹ thuật **Delayed Double Delete** hoặc đẩy sự kiện từ DB Binlog/CDC (Debezium) để đồng bộ Cache tuần tự.',
      },
      {
        title: 'Quên đặt `maxmemory-policy` hoặc dùng chung Redis Cache với Redis Session',
        scenario: 'Đặt cả Cache sản phẩm lẫn Session đăng nhập vào chung 1 Redis có `allkeys-lru` (hoặc quên đặt policy nên mặc định là `noeviction`).',
        impact: 'Nếu dùng `noeviction`: RAM đầy → Redis báo `OOM` làm sập toàn bộ ghi mới. Nếu dùng chung `allkeys-lru`: khi cache đầy, Redis đuổi ngẫu nhiên luôn Session khiến hàng loạt khách đang thanh toán bị đăng xuất đột ngột!',
        mitigation: 'Bắt buộc **tách riêng cụm Redis Cache** (`allkeys-lru` hoặc `allkeys-lfu`) khỏi **cụm Redis Session / Queue** (cấp đủ RAM + giám sát cảnh báo từ mốc 70%).',
      },
      {
        title: 'Lệnh `KEYS *` đánh sập toàn bộ Redis Production trong tích tắc',
        scenario: 'Lập trình viên muốn xóa toàn bộ cache sản phẩm nên SSH vào chạy lệnh `KEYS product:*` trên Redis đang chứa 20 triệu key.',
        impact: '`KEYS *` quét toàn bộ 20 triệu key đồng bộ trên Main Thread duy nhất → Redis đóng băng hoàn toàn 5–10 giây khiến toàn bộ API timeout dây chuyền!',
        mitigation: 'Tuyệt đối cấm chạy `KEYS *` trên production (có thể đổi tên/vô hiệu hóa lệnh `KEYS` trong `redis.conf` bằng `rename-command KEYS ""`); luôn dùng **`SCAN`** duyệt từng lô nhỏ không khóa luồng.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đặt TTL và xử lý khi RAM Redis đầy',
        junior: 'Ghi hàng triệu key vào Redis mà không đặt `TTL` (`EX`), cũng không cấu hình `maxmemory-policy` → đến một ngày đẹp trời Redis đầy RAM trả lỗi `OOM command not allowed` đánh sập cả web!',
        senior: 'Luôn tách riêng **Redis Cache** (bật `maxmemory` ở 70% RAM + `allkeys-lfu` và mọi key đều có `TTL + Jitter`) tách biệt hoàn toàn với **Redis Session / Queue**.',
      },
      {
        topic: 'Cập nhật Cache khi dữ liệu Database thay đổi',
        junior: 'Sửa DB xong là cố `SET` luôn giá trị mới đè vào Redis mà không tính tới trường hợp 2 request ghi đồng thời ghi ngược thứ tự.',
        senior: 'Ưu tiên **`Update DB → DEL Redis`** (Invalidate) kèm TTL hữu hạn; với các bảng cực nhạy cảm thì đồng bộ qua luồng Binlog/CDC để đảm bảo đúng thứ tự ghi.',
      },
      {
        topic: 'Lấy khóa phân tán chống Cache Stampede',
        junior: 'Chạy 2 lệnh tách rời: `SETNX lock:1 1` rồi dòng sau mới chạy `EXPIRE lock:1 5` → nếu App crash ngay giữa 2 lệnh, khóa sống vĩnh viễn (Deadlock)!',
        senior: 'Luôn gộp nguyên tử 1 lệnh duy nhất `SET lock:1 <uuid> NX PX 3000`, và khi mở khóa dùng Lua script kiểm tra đúng `<uuid>` của mình mới xóa.',
      },
      {
        topic: 'Xóa nhóm key theo tiền tố trên Production',
        junior: 'Chạy `KEYS user:*` rồi gọi `DEL` xóa hàng loạt trực tiếp trên production lúc đang có khách.',
        senior: 'Dùng `SCAN` lặp từng lô nhỏ kết hợp `UNLINK` bất đồng bộ (hoặc dùng kỹ thuật tăng phiên bản key `v2:user:*` để vô hiệu hóa tức thì trong O(1)!).',
      },
    ],
    myths: [
      {
        myth: 'Redis chạy nhanh chỉ vì nó lưu dữ liệu trên RAM.',
        truth:
          'RAM là nền tảng quan trọng nhưng chưa đủ! Redis còn siêu nhanh nhờ: (1) Cấu trúc dữ liệu viết bằng C tối ưu sẵn (Hash, ZSet, Bitmap, HyperLogLog); (2) Mô hình I/O Multiplexing (`epoll`) đơn luồng không tốn chi phí context-switch và khóa luồng; (3) Giao thức RESP cực gọn nhẹ.',
      },
      {
        myth: 'Đã có Redis thì có thể bỏ hẳn Database quan hệ (PostgreSQL/MySQL) cho gọn và nhanh.',
        truth:
          'Dù Redis có cơ chế lưu đĩa RDB/AOF, nó không có ACID transaction đa bảng phức tạp, không tối ưu truy vấn lọc/JOIN linh hoạt và chi phí RAM đắt gấp ~15–20 lần ổ đĩa SSD. Redis sinh ra để **tăng tốc và bảo vệ Database**, không thay thế Database cốt lõi.',
      },
      {
        myth: 'Càng đặt TTL dài (ví dụ 24 giờ) thì hệ thống càng tốt vì Cache HIT càng cao.',
        truth:
          'TTL quá dài làm tăng mạnh rủi ro **dữ liệu cũ (Stale Data)** khi lỡ sót một nhánh xóa cache, đồng thời chiếm dụng RAM lâu cho các sản phẩm đã hết hot. Kỹ sư giỏi luôn chọn TTL cân bằng theo tần suất thay đổi dữ liệu kết hợp Invalidation chủ động.',
      },
      {
        myth: 'Cứ bật Redis Cache là có thể cache luôn số dư ví tiền hoặc số lượng tồn kho lúc bấm Thanh toán.',
        truth:
          'Cực kỳ nguy hiểm! Số dư ví tiền và tồn kho khi trừ đơn thật yêu cầu nhất quán chặt (Strong Consistency). Dùng Cache-Aside có độ trễ vài giây sẽ gây **bán lố tồn kho (Overselling)** hoặc **rút âm tiền (Double Spending)**!',
      },
    ],
    references: [
      { label: 'Redis Docs — Key Eviction Policies (LRU / LFU)', url: 'https://redis.io/docs/latest/develop/reference/eviction/' },
      { label: 'AWS Whitepaper — Database Caching Strategies Using Redis', url: 'https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html' },
      { label: 'Redis Docs — Distributed Locks with Redis (SET NX PX)', url: 'https://redis.io/docs/latest/develop/use-cases/patterns/distributed-locks/' },
      { label: 'Meta Engineering — Scaling Memcache at Facebook (Leases & Thundering Herd)', url: 'https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki — Trang Flash Sale 00:00',
      tag: 'Cache-Aside + L1 Hot Key + Jitter',
      title: 'Gánh 50.000 lượt xem sản phẩm/giây mà PostgreSQL chỉ chạy 15% CPU',
      story:
        'Trong khung giờ Flash Sale 11.11, chỉ 10 mặt hàng giảm giá sốc có thể chiếm tới 40% toàn bộ lưu lượng xem chi tiết sản phẩm. Nếu để toàn bộ 50.000 req/s đổ về một shard Redis, chính shard Redis đó cũng bị nghẽn Hot Key! Giải pháp thực tế là kết hợp **2 tầng cache**: tầng L1 Local Cache ngay trong RAM từng App Server (TTL siêu ngắn 2–3 giây hấp thụ cơn bão lặp lại) đi kèm tầng L2 Redis Cluster (TTL có Jitter + worker nền làm mới sớm trước khi hết hạn để không bao giờ xảy ra Stampede).',
      takeaway: 'Với lưu lượng khủng, kết hợp L1 Local Cache + L2 Redis + Làm mới nền là công thức chống cả Stampede lẫn Hot Key.',
    },
    {
      app: 'MoMo / ZaloPay — Sự kiện Lắc Xì & Bảng xếp hạng Tết',
      tag: 'Redis Sorted Set & Write-Behind',
      title: 'Cập nhật hàng chục nghìn điểm thưởng mỗi giây mà không làm khóa bảng SQL',
      story:
        'Trong đêm Giao thừa với hàng triệu người cùng tham gia sự kiện Lắc Xì hay đua top bảng xếp hạng, nếu mỗi lần người dùng chạm màn hình đều chạy `UPDATE users SET score = score + 1` trên PostgreSQL thì tranh chấp khóa dòng (row lock) sẽ khiến Database treo cứng ngay lập tức. Thay vào đó, hệ thống cộng điểm nguyên tử trên **Redis Sorted Set (`ZINCRBY`)** với tốc độ 100.000 thao tác/giây, trả bảng xếp hạng top 100 trong < 1 ms và dùng worker **Write-Behind** xả lô dữ liệu đều đặn xuống Database để lưu trữ dài hạn.',
      takeaway: 'Chọn đúng cấu trúc dữ liệu Redis (Sorted Set) kết hợp Write-Behind giúp gánh tải ghi gấp hàng trăm lần SQL thuần.',
    },
    {
      app: 'Meta (Facebook) — Kỹ thuật Lease chống Cache Stampede',
      tag: 'Kiến trúc Cache quy mô tỷ người dùng',
      title: 'Giải quyết đồng thời cả Thundering Herd lẫn Stale Set trên hàng nghìn máy chủ Cache',
      story:
        'Trong bài báo kinh điển "Scaling Memcache at Facebook" công bố tại hội nghị USENIX NSDI, các kỹ sư Meta chỉ ra hai vấn đề sống còn khi hàng nghìn web server dùng chung lớp cache: một hot key vừa bị xóa sẽ gây cơn bão truy vấn (Thundering Herd) và ghi đè giá trị cũ (Stale Set). Họ sáng tạo ra cơ chế **Lease** (tương tự token khóa nguyên tử): khi MISS, chỉ 1 request nhận được mã Lease hợp lệ xuống DB đọc lại, các request khác được báo chờ ngắn vài mili-giây; nếu có lệnh xóa cache chen ngang thì mã Lease cũ tự động mất hiệu lực.',
      takeaway: 'Cơ chế khóa có token duy nhất (Lease / `SET lock <token> NX PX`) là nền tảng giúp caching an toàn ở quy mô lớn.',
    },
  ],
  lab: {
    summary:
      'Đầu tiên hãy trải nghiệm trực quan tỉ lệ Cache HIT/MISS và kịch bản hết hạn TTL trên **Cache Simulator** ở Tab ④, sau đó thực hành 5 lệnh Redis thực chiến trên Windows PowerShell với Docker Redis (hoặc bấm "Chạy thử ngay" trên trình giả lập Terminal).',
    tools: ['Cache Simulator (Tab ④)', 'Windows PowerShell', 'Docker Desktop / Redis'],
    steps: [
      {
        title: 'Bước 1: Khởi chạy 1 Redis 7 Server gọn nhẹ bằng Docker trên Windows',
        instruction:
          'Mở Windows PowerShell và khởi động một container Redis tên `demo-redis` lắng nghe ở cổng `6379`.',
        command: 'docker run --name demo-redis -d -p 127.0.0.1:6379:6379 redis:7-alpine',
        expectedOutput: '9f4a2c8b1d0e7a3f5c9b2e4d8a1c6f0e9b3a7d2c1e5f8a4b6c9d0e1f2a3b4c5d',
        tip: 'Chú ý ta bind `-p 127.0.0.1:6379:6379` để chỉ cho máy cục bộ truy cập, tránh hở cổng Redis ra mạng LAN!',
      },
      {
        title: 'Bước 2: Ghi key có hạn sử dụng (TTL) mô phỏng Cache-Aside',
        instruction:
          'Dùng `redis-cli` lưu thông tin giá sản phẩm `product:16` kèm thời gian sống `EX 30` (30 giây tự động hết hạn).',
        command: 'docker exec demo-redis redis-cli SET product:16 "22990000" EX 30',
        expectedOutput: 'OK',
      },
      {
        title: 'Bước 3: Đọc lại key (Cache HIT) và kiểm tra số giây TTL còn lại',
        instruction:
          'Kiểm tra xem key `product:16` còn sống bao nhiêu giây bằng lệnh `TTL`. Khi hết 30 giây, Redis sẽ tự xóa và trả `-2`.',
        command: 'docker exec demo-redis redis-cli TTL product:16',
        expectedOutput: '(integer) 26',
        tip: 'Quy ước Redis: số dương = số giây còn lại; `-1` = key KHÔNG CÓ TTL (rất nguy hiểm cho Cache!); `-2` = key không tồn tại / đã hết hạn.',
      },
      {
        title: 'Bước 4: Thực hành khóa nguyên tử chống Cache Stampede với cờ NX + PX',
        instruction:
          'Chạy lệnh `SET lock:hot token-A NX PX 5000` (chỉ tạo nếu chưa tồn tại và tự hủy sau 5.000 ms). Thử chạy lại ngay lần thứ hai trong vòng 5 giây để thấy request sau nhận `(nil)` và không lao xuống Database!',
        command: 'docker exec demo-redis redis-cli SET lock:hot "token-A" NX PX 5000',
        expectedOutput: 'OK',
        tip: 'Chạy lại đúng lệnh trên trong 5 giây sẽ thấy `(nil)` — nghĩa là đã có người khác giữ khóa đi đọc DB rồi!',
      },
      {
        title: 'Bước 5: Dùng UNLINK bất đồng bộ thay cho DEL & kiểm tra bộ nhớ Redis',
        instruction:
          'Thử xóa key `product:16` bằng lệnh `UNLINK` (giải phóng bộ nhớ ngầm không làm khựng Main Thread, cực kỳ quan trọng với Big Key).',
        command: 'docker exec demo-redis redis-cli UNLINK product:16',
        expectedOutput: '(integer) 1',
      },
    ],
    reflectionQuestions: [
      'Tại sao lệnh khóa chống Stampede bắt buộc phải gộp cả `NX` và `PX` (thời gian hết hạn) trong **cùng một lệnh nguyên tử**, thay vì chạy `SETNX` rồi dòng tiếp theo mới chạy `EXPIRE`?',
      'Điều gì sẽ xảy ra nếu ta đặt cả Redis Cache sản phẩm lẫn Redis Session đăng nhập vào chung 1 instance dùng chính sách `allkeys-lru`?',
      'Vì sao khi trả lại khóa chống Stampede, ta cần lưu một `token` ngẫu nhiên và dùng Lua script kiểm tra đúng `token` của mình trước khi `DEL lock`?',
      'Nếu bạn chạy lệnh `TTL` trên một key Cache sản phẩm và nhận được kết quả `-1`, điều đó cảnh báo nguy cơ gì trong tương lai?',
    ],
  },
  quiz: [
    {
      id: 'm7-05-q1',
      kind: 'single',
      prompt: 'Trong chiến lược **Cache-Aside (Lazy Loading)**, khi dữ liệu sản phẩm bị thay đổi, thứ tự thao tác an toàn và phổ biến nhất là gì?',
      options: [
        'Xóa (`DEL`) key trên Redis trước rồi mới chạy lệnh `UPDATE` vào Database để tránh đọc dữ liệu cũ',
        'Cập nhật đồng thời cả Redis và Database trong cùng một lệnh `SET` rồi chờ TTL tự động hết hạn',
        'Cập nhật Database trước, sau đó xóa (`DEL`) key tương ứng trên Redis',
        'Chỉ ghi giá trị mới vào Redis trước và để cron job đồng bộ xuống Database vào cuối mỗi giờ',
      ],
      correctIndex: 2,
      explanation:
        'Cập nhật Database (Source of Truth) trước rồi `DEL` key Redis giúp tránh lỗi lệch dữ liệu do ghi đè ngược thứ tự khi có nhiều request cập nhật chạy đồng thời.',
    },
    {
      id: 'm7-05-q2',
      kind: 'single',
      prompt: 'Thảm họa **Cache Penetration** (Xuyên thủng Cache) xảy ra trong tình huống nào?',
      options: [
        'Hàng chục nghìn key sản phẩm được nạp cùng một giá trị TTL cố định nên đồng loạt hết hạn vào cùng một thời điểm',
        'Nhiều request truy vấn ID không tồn tại khiến cả Redis lẫn DB đều trống và đánh thẳng xuống DB',
        'Một key cực nóng vừa hết hạn TTL khiến hàng nghìn request đồng thời lao xuống Database tính lại kết quả',
        'Dung lượng RAM của Redis chạm ngưỡng `maxmemory` làm hệ thống tự động từ chối mọi lệnh ghi mới',
      ],
      correctIndex: 1,
      explanation:
        'Vì ID không tồn tại nên không có gì được lưu vào Redis theo cách thông thường; giải pháp là validate ID sớm, cache giá trị rỗng ngắn hạn (Null Cache) và đặt **Bloom Filter** chặn từ cửa.',
    },
    {
      id: 'm7-05-q3',
      kind: 'incident',
      context:
        'Lúc 00:00 mỗi ngày, hệ thống chạy cron job nạp sẵn 50.000 sản phẩm vào Redis với cùng một hạn sử dụng `TTL = 3600` giây. Đúng 01:00:00, CPU của PostgreSQL đột ngột vọt lên 100% và toàn bộ website sập trong 3 phút!',
      prompt: 'Đây là thảm họa gì và cách sửa đơn giản, hiệu quả nhất là gì?',
      options: [
        'Cache Penetration → đặt thêm Bloom Filter phía trước Redis để lọc các mã sản phẩm không tồn tại',
        'Cache Stampede trên một key nóng → tăng `maxmemory` của Redis lên gấp đôi và tắt chính sách LRU',
        'Big Key Blocking → thay lệnh xóa đồng bộ `DEL` bằng lệnh giải phóng nền `UNLINK` trên Redis',
        'Cache Avalanche → cộng thêm độ lệch ngẫu nhiên (Random Jitter) vào TTL của từng key',
      ],
      correctIndex: 3,
      explanation:
        'Tất cả 50.000 key hết hạn đúng 1 tích tắc tạo cơn sóng tuyết lở đổ vào DB. Random Jitter dàn đều thời điểm hết hạn ra nhiều phút để Database hấp thụ êm ái.',
    },
    {
      id: 'm7-05-q4',
      kind: 'single',
      prompt: 'Vì sao chiến lược **Write-Behind (Write-Back)** KHÔNG nên dùng cho nghiệp vụ chuyển khoản ngân hàng?',
      options: [
        'Dữ liệu mới ghi trên RAM Redis chưa kịp xả xuống DB nên có nguy cơ mất giao dịch nếu Redis sự cố',
        'Write-Behind khóa toàn bộ bảng Database trong suốt quá trình đồng bộ lô nên tốc độ xử lý chậm hơn ghi trực tiếp',
        'Redis chỉ hỗ trợ kiểu dữ liệu chuỗi không có phép cộng trừ nguyên tử nên dễ gây sai lệch số dư tài khoản',
        'Chiến lược Write-Behind yêu cầu tắt giao thức mã hóa TLS nội bộ nên vi phạm tiêu chuẩn bảo mật PCI-DSS',
      ],
      correctIndex: 0,
      explanation:
        'Write-Behind đánh đổi độ bền vững (Durability) để lấy tốc độ ghi cực cao; chỉ nên dùng cho bộ đếm lượt xem, thả tim, bảng xếp hạng sự kiện — tuyệt đối không dùng cho giao dịch tài chính.',
    },
    {
      id: 'm7-05-q5',
      kind: 'single',
      prompt: 'Cách nào giúp hóa giải **Cache Stampede (Thundering Herd)** khi 1 key siêu hot vừa hết hạn TTL?',
      options: [
        'Chuyển toàn bộ các key nóng sang chế độ không đặt TTL (`-1`) và chỉ xóa thủ công bằng lệnh `KEYS *` mỗi khi đổi giá',
        'Gọi tách rời hai lệnh `SETNX lock 1` rồi `EXPIRE lock 5` kết hợp tăng `max_connections` của PostgreSQL lên mức tối đa',
        'Dùng khóa nguyên tử (`SET lock <token> NX PX`) / Singleflight cho 1 request nạp DB, hoặc làm mới nền trước hạn',
        'Bật chính sách `noeviction` trên Redis để đảm bảo các key siêu nóng không bao giờ bị đẩy ra khỏi bộ nhớ RAM',
      ],
      correctIndex: 2,
      explanation:
        'Mutex Lock / Singleflight ngăn hàng nghìn request đồng thời cùng lao xuống DB tính lại 1 kết quả giống hệt nhau; còn Early Refresh giúp key hot không bao giờ bị MISS.',
    },
    {
      id: 'm7-05-q6',
      kind: 'incident',
      context:
        'Công ty đặt cả Cache danh sách sản phẩm lẫn Session đăng nhập của 200.000 người dùng trên cùng 1 máy chủ Redis 4 GB với cấu hình `maxmemory-policy allkeys-lru`. Đêm khuyến mãi 11.11, lượng sản phẩm mới được cache tăng đột biến chạm trần 4 GB — ngay lập tức hàng chục nghìn khách đang ở bước thanh toán bị văng đăng xuất hàng loạt!',
      prompt: 'Nguyên nhân gốc rễ là gì và cách khắc phục kiến trúc đúng đắn nhất?',
      options: [
        'Chính sách `allkeys-lru` tự động xóa toàn bộ key không có TTL trước tiên → chỉ cần gắn TTL cố định cho Session',
        'Dùng chung 1 cụm `allkeys-lru` khiến Redis đuổi nhầm key Session khi đầy RAM → cần tách riêng 2 cụm',
        'Lưu lượng 11.11 làm đầy hàng đợi kết nối của Redis khiến trình duyệt không xác thực được Cookie phiên đăng nhập',
        'Thiếu Random Jitter cho các key Session khiến 200.000 phiên đăng nhập hết hạn đồng loạt đúng lúc cao điểm',
      ],
      correctIndex: 1,
      explanation:
        'Cache là dữ liệu tạm có thể đuổi thoải mái (`allkeys-lru`/`allkeys-lfu`), còn Session là dữ liệu trạng thái người dùng không được phép bị đuổi ngẫu nhiên. Luôn tách biệt 2 cụm Redis khác nhau!',
    },
  ],
  interview: [
    {
      question:
        'Giải thích cách hoạt động của **Bloom Filter** trong việc chống Cache Penetration và đặc tính sai số của nó.',
      answer:
        'Bloom Filter là cấu trúc dữ liệu mảng bit cực gọn dùng nhiều hàm băm (hash functions) để kiểm tra sự tồn tại của phần tử. Nó có tính chất vàng: nếu Bloom Filter kết luận **"KHÔNG tồn tại"** thì chắc chắn 100% không có trong Database (chặn ngay tại cửa, tốn 0 query DB); nếu kết luận **"CÓ THỂ tồn tại"** thì có tỉ lệ nhỏ dương tính giả (false positive, VD 1%) mới phải đi kiểm tra tiếp ở Redis/DB. Nhờ vậy chỉ tốn vài MB RAM là có thể triệt tiêu tới 99% cuộc tấn công Cache Penetration!',
    },
    {
      question:
        'Tại sao xóa một key khổng lồ (Big Key) trong Redis trên Production nên dùng lệnh `UNLINK` thay cho `DEL`, và cấm chạy `KEYS *`?',
      answer:
        'Vì luồng thực thi lệnh của Redis là **Single-Threaded**: `DEL` thu hồi bộ nhớ đồng bộ ngay trên Main Thread — xóa một Hash/List vài triệu phần tử có thể làm treo toàn bộ Redis hàng trăm mili-giây. Lệnh `UNLINK` chỉ gỡ tham chiếu key tức thì trong O(1) rồi giao việc thu hồi RAM cho background thread xử lý ngầm. Tương tự, `KEYS *` quét toàn bộ không gian key đồng bộ gây đóng băng server, phải thay bằng `SCAN` duyệt từng lô nhỏ.',
    },
    {
      question:
        'Khi sử dụng Redis `SET lock <token> NX PX 3000` làm khóa chống Stampede, điều gì xảy ra nếu thao tác đọc DB mất tới 4.000 ms (lâu hơn thời gian hết hạn 3.000 ms của khóa)?',
      answer:
        'Sau 3.000 ms, khóa tự hết hạn và request B sẽ lấy được khóa mới; đến mốc 4.000 ms khi request A chạy xong và gọi `DEL lock` thông thường thì A sẽ **xóa nhầm khóa đang thuộc về B**! Vì vậy khi tạo khóa phải gán một giá trị duy nhất (`token = UUID`) và lúc mở khóa bắt buộc dùng **Lua script nguyên tử**: chỉ `DEL` khi `GET(lockKey) == token` của chính mình.',
    },
  ],
  deliverable: {
    title: 'Thiết kế lớp Redis Caching chống 3 thảm họa cho API Xem chi tiết Flash Sale',
    brief: `API \`GET /api/flash-sales/:id\` đón **30.000 request/giây** trong giờ vàng 00:00. Thông tin mô tả, giá niêm yết và tồn kho hiển thị cho phép trễ tối đa 10 giây (còn lúc khách bấm Đặt hàng thật sẽ trừ kho nguyên tử trực tiếp ở bước thanh toán riêng).

Hãy viết bản thiết kế kỹ thuật gồm 4 phần:
1) Quy ước đặt tên Key, giới hạn kích thước Value và công thức TTL chống **Cache Avalanche**
2) Chiến lược chống **Cache Stampede** và **Hot Key** cho 5 sản phẩm siêu hot chiếm 50% lưu lượng
3) Cơ chế chống **Cache Penetration** khi bot quét hàng trăm nghìn ID giả
4) Cấu hình \`maxmemory-policy\`, tách cụm Redis và phương án ứng phó khi Redis bị restart mất trắng cache (Cold Start).`,
    rubric: [
      '25% Thiết kế key rõ ràng (VD: `fs:detail:v1:{id}`), value rút gọn < 5 KB và TTL có Random Jitter (`10 + random(0..5)` giây)',
      '30% Hóa giải đồng thời Stampede & Hot Key bằng Background Pre-warming / Mutex Lock nguyên tử kết hợp L1 Local Cache 2 giây trên App Server',
      '25% Chống Penetration đa tầng: validate format ID sớm + Bloom Filter (hoặc Negative Cache `__NULL__` TTL 30s)',
      '20% Chọn đúng `allkeys-lfu` (hoặc `allkeys-lru`), tách riêng cụm Redis Cache khỏi Session và có kế hoạch bảo vệ DB khi Cold Start',
    ],
    sampleSolution: `- **1) Quy ước Key, Value & TTL chống Avalanche:**
  - Key: \`fs:detail:v1:{id}\` (gắn version \`v1\` giúp đổi schema hoặc vô hiệu hóa hàng loạt chỉ bằng đổi sang \`v2\`).
  - Value: JSON rút gọn dưới 5 KB (chỉ chứa tên, ảnh, giá, tồn kho ước lượng — tránh Big Key).
  - TTL: \`10 + random(0..5)\` giây (**Random Jitter**) để 50.000 sản phẩm không bao giờ hết hạn cùng 1 tích tắc.
- **2) Chống Stampede & Hot Key cho top 5 sản phẩm:**
  - Chạy một **Background Refresher** định kỳ mỗi 7 giây tự đọc DB và ghi mới vào Redis cho top 5 sản phẩm (luôn làm mới trước khi TTL 10–15s hết hạn → **không bao giờ bị MISS**).
  - Bật thêm **L1 Local In-Memory Cache** (TTL 2 giây) ngay trên từng App Server Node.js/Go để hấp thụ 15.000 req/s của top 5 sản phẩm mà không làm nghẽn 1 nhân CPU của Redis.
  - Với các sản phẩm thường khác, áp khóa nguyên tử \`SET lock:fs:{id} <uuid> NX PX 2000\` + Lua unlock.
- **3) Chống Penetration:**
  - Lớp 1: Chặn ngay ID sai định dạng bằng regex số nguyên dương tại tầng API.
  - Lớp 2: Nạp toàn bộ danh sách ID Flash Sale hợp lệ vào **Bloom Filter** (chỉ tốn vài trăm KB RAM) để chặn 99% ID giả trước khi hỏi DB; dự phòng lưu \`"__NULL__"\` trong 30 giây nếu vẫn lọt qua.
- **4) Quản trị RAM, Tách cụm & Cold Start:**
  - Tách hoàn toàn cụm **Redis Cache** (bật \`maxmemory\` ở 70% RAM + \`maxmemory-policy allkeys-lfu\` để ưu tiên giữ sản phẩm hot) khỏi cụm **Redis Session / Queue**.
  - Triển khai Redis HA (Sentinel/Cluster có Replica) để không mất trắng cache; đồng thời chuẩn bị sẵn script **Cache Warming** và Circuit Breaker bảo vệ Database trong trường hợp cực đoan mất cả cụm.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Tại sao tuyệt đối không nên cache kết quả kiểm tra **số dư ví tiền** hay **tồn kho lúc khách bấm Thanh toán thật** bằng Cache-Aside có TTL 60 giây?',
      expectedPoints:
        'Vì Cache-Aside chấp nhận độ trễ đồng bộ (Eventual Consistency). Với tồn kho thanh toán thật hoặc số dư ví tiền, dữ liệu cũ dù chỉ 2 giây sẽ dẫn ngay tới **bán vượt tồn kho (Overselling)** hoặc **rút âm tiền (Double Spending)**! Các thao tác tài chính phải đọc/trừ nguyên tử trực tiếp trong Database Transaction (`SELECT ... FOR UPDATE` / Optimistic Locking) hoặc Lua script nguyên tử có đồng bộ chặt.',
    },
    {
      role: 'Security Lead',
      question:
        'Trên mạng có hàng nghìn máy chủ Redis bị hacker chiếm quyền và cài mã độc đào tiền ảo chỉ vì cấu hình mặc định — những lỗi bảo mật Redis phổ biến nhất là gì và khóa lại thế nào?',
      expectedPoints:
        '(1) Để Redis lắng nghe công khai `0.0.0.0:6379` không có tường lửa (phải bind `127.0.0.1` hoặc IP mạng nội bộ VPC + khóa Firewall); (2) Không đặt mật khẩu / ACL (`requirepass` / Redis ACL phân quyền tối thiểu); (3) Để mở các lệnh nguy hiểm như `FLUSHALL`, `CONFIG`, `KEYS` cho mọi kết nối (cần vô hiệu hóa hoặc giới hạn bằng ACL); (4) Bật mã hóa TLS nếu dữ liệu nhạy cảm truyền qua mạng giữa các node.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Nếu toàn bộ cụm Redis Cache đột ngột bị restart mất trắng toàn bộ dữ liệu trong giờ cao điểm (Cold Cache), chuyện gì sẽ xảy ra với Database và bạn cứu hệ thống như thế nào?',
      expectedPoints:
        'Tỉ lệ Cache HIT rơi tự do từ 99% về 0% tạo cơn bão truy vấn (Cold Start Avalanche) đánh sập Database trong vài giây. Quy trình ứng cứu: (1) Bật **Rate Limit / Load Shedding / Circuit Breaker** ở biên để giữ Database sống sót (chấp nhận từ chối tạm một phần lưu lượng thay vì chết 100%); (2) Chạy script **Cache Warming** nạp dần top hot keys với tốc độ kiểm soát; (3) Về dài hạn, luôn chạy Redis High Availability (Primary + Replica + Sentinel/Cluster) để tránh mất trắng cache.',
    },
  ],
};

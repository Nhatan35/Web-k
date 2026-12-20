import type { Lesson } from '../../types';

export const m7_05_redis_cache: Lesson = {
  slug: 'm7-05-redis-cache',
  module: 7,
  order: 5,
  code: '7.5',
  title: 'Lớp cache phía server (Redis)',
  subtitle: 'Làm chủ bộ nhớ đệm in-memory siêu tốc: Cache-Aside, Write-Through, Write-Behind; chiến lược TTL & Cache Invalidation; và cách hóa giải 3 thảm họa Cache Stampede, Penetration, Avalanche.',
  minutes: 18,
  level: 'intermediate',
  simulator: 'cache-sim',
  outcomes: [
    'Giải thích vì sao Redis (RAM) nhanh gấp 50–100 lần truy vấn ổ đĩa Database (PostgreSQL/MySQL)',
    'Phân biệt và chọn đúng 3 chiến lược ghi/đọc cache: Cache-Aside, Write-Through và Write-Behind',
    'Thiết kế TTL và cơ chế Cache Invalidation để hạn chế dữ liệu cũ (Stale Data)',
    'Nhận diện và phòng chống 3 thảm họa kinh điển: Cache Stampede, Cache Penetration và Cache Avalanche',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client (10k req/s)', sublabel: 'Xem sản phẩm hot', x: 115, y: 230 },
    { id: 'api', kind: 'server', label: 'API Server', sublabel: 'Cache-Aside + Lock', x: 400, y: 230 },
    { id: 'redis', kind: 'cache', label: 'Redis Cache (RAM)', sublabel: 'Độ trễ ~0.5 ms · TTL', x: 690, y: 120 },
    { id: 'db', kind: 'db', label: 'Database (SSD)', sublabel: 'Độ trễ ~25–80 ms', x: 690, y: 345 },
  ],
  edges: [
    { from: 'client', to: 'api', label: 'GET /product/iphone-16' },
    { from: 'api', to: 'redis', label: '1. Tra RAM (~0.5 ms)' },
    { from: 'api', to: 'db', label: '2. Chỉ gọi khi MISS (~40 ms)' },
  ],
  steps: [
    {
      title: 'Vấn đề: 10.000 khách cùng xem 1 trang sản phẩm khiến Database cháy CPU!',
      shortTitle: 'Nghẽn DB',
      phase: 'problem',
      body: 'Database quan hệ (PostgreSQL/MySQL) phải đọc đĩa, parse SQL và thực hiện phép `JOIN` nhiều bảng — mỗi truy vấn mất ~20–80 ms. Khi 10.000 người/giây cùng đọc đúng 1 bản ghi `iphone-16`, Database lập tức đạt 100% CPU và sập toàn bộ hệ thống!',
      visibleNodes: ['client', 'api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: '10.000 req/s' },
        { from: 'api', to: 'db', type: 'request', label: '10.000 SELECT JOIN/s!' },
        { from: 'db', to: 'api', type: 'error', label: 'CPU 100% · Too many connections' },
      ],
      metrics: { 'Độ trễ DB': '~50 ms (quá tải → timeout)', 'Tỉ lệ Đọc/Ghi': 'Thường 95% Đọc : 5% Ghi' },
    },
    {
      title: 'Chiến lược phổ biến nhất: Cache-Aside (Lazy Loading) với Redis',
      shortTitle: 'Cache-Aside',
      phase: 'solution',
      body: 'App hỏi **Redis** trước (`GET product:16`). Nếu **HIT**: trả ngay trong **~0.5 ms** (nhanh gấp 100 lần!). Nếu **MISS**: App mới đọc từ DB, ghi kết quả vào Redis kèm hạn sử dụng (**`TTL = 300s`**) rồi trả cho khách.',
      visibleNodes: ['client', 'api', 'redis', 'db'],
      highlight: ['redis'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'GET /product/16' },
        { from: 'api', to: 'redis', type: 'request', label: 'GET product:16 → MISS' },
        { from: 'api', to: 'db', type: 'request', label: 'SELECT từ DB (1 lần)' },
        { from: 'api', to: 'redis', type: 'event', label: 'SETEX product:16 300 {...}' },
        { from: 'api', to: 'client', type: 'response', label: '9.999 req sau → HIT 0.5 ms!' },
      ],
      metrics: { 'Tốc độ Redis': '~0.5 ms (RAM)', 'Tải lên DB': 'Giảm tới 99%' },
    },
    {
      title: 'Khi dữ liệu đổi: Cache Invalidation & Write-Through vs Write-Behind',
      shortTitle: 'Ghi & Xóa',
      phase: 'solution',
      body: 'Nếu chủ shop vừa sửa giá từ 25 triệu xuống 20 triệu, làm sao tránh khách vẫn thấy giá cũ? Chuẩn nhất với **Cache-Aside** là: **Cập nhật DB trước → Xóa (`DEL`) key trên Redis sau** (không tự update đè dễ race condition). Ngoài ra có **Write-Through** (ghi đồng thời cả 2) và **Write-Behind** (ghi Redis trước, xả dần xuống DB — siêu nhanh nhưng rủi ro mất dữ liệu nếu Redis sập).',
      visibleNodes: ['api', 'redis', 'db'],
      highlight: ['api', 'redis', 'db'],
      packets: [
        { from: 'api', to: 'db', type: 'request', label: '1. UPDATE price = 20tr (DB)' },
        { from: 'api', to: 'redis', type: 'error', label: '2. DEL product:16 (Invalidate)' },
      ],
      metrics: { 'Quy tắc vàng': 'Update DB trước, DEL Cache sau', 'TTL': 'Lưới an toàn cuối cùng' },
    },
    {
      title: 'Thảm họa #1: Cache Stampede (Thundering Herd) — Đàn trâu phá chuồng!',
      shortTitle: 'Stampede',
      phase: 'problem',
      body: 'Đúng giây thứ 300, key siêu hot `flashsale:home` vừa hết hạn TTL! Ngay khoảnh khắc 1 mili-giây đó, **5.000 request đồng thời bị MISS** và tất cả cùng lao thẳng xuống chọc DB để tính lại cùng 1 kết quả → DB sập tức thì!',
      visibleNodes: ['client', 'api', 'redis', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'api', to: 'redis', type: 'error', label: '5.000 req cùng MISS 1 key hot!' },
        { from: 'api', to: 'db', type: 'error', label: '5.000 query giống hệt đánh sập DB!' },
      ],
      metrics: { 'Cách trị': 'Distributed Lock (Singleflight)', 'Hoặc': 'Gia hạn nền (Early Refresh)' },
    },
    {
      title: 'Thảm họa #2 & #3: Cache Penetration & Cache Avalanche',
      shortTitle: '2 Thảm họa',
      phase: 'problem',
      body: '**Cache Penetration (Xuyên thủng)**: Kẻ tấn công bắn liên tục ID không hề tồn tại (`product:-999`, `product:xyz`) → Redis luôn MISS → 100% đâm thẳng xuống DB! Trị bằng **Cache giá trị rỗng (Null Cache ngắn)** + **Bloom Filter**. **Cache Avalanche (Tuyết lở)**: Hàng vạn key đặt chung 1 mốc hết hạn (VD: cùng TTL `3600s` lúc 00:00) → hết hạn đồng loạt đánh sập DB! Trị bằng **Jitter (cộng thêm thời gian ngẫu nhiên `3600 + random(0..300s)`)**.',
      visibleNodes: ['client', 'api', 'redis', 'db'],
      highlight: ['redis', 'db'],
      packets: [
        { from: 'client', to: 'api', type: 'error', label: 'GET /product/-999 (không tồn tại)' },
        { from: 'api', to: 'redis', type: 'event', label: 'Bloom Filter chặn / Cache NULL 60s' },
      ],
      metrics: { 'Penetration': 'Bloom Filter + Null Cache', 'Avalanche': 'TTL + Random Jitter' },
    },
    {
      title: 'Tổng kết: Redis không chỉ là Cache — mà còn là bộ đệm bảo vệ sự sống cho DB',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Luôn nhớ: Cache chỉ là **bản sao tạm (ephemeral)**, Database mới là nguồn chân lý (**Source of Truth**). Thiết kế tốt là khi Redis tắt đột ngột hay đầy RAM (chính sách đuổi `allkeys-lru`), hệ thống vẫn xử lý được lỗi êm ái mà không làm hỏng dữ liệu khách.',
      visibleNodes: ['client', 'api', 'redis', 'db'],
      highlight: ['redis'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'Traffic ổn định' },
        { from: 'api', to: 'redis', type: 'response', label: 'HIT 99% · ~0.5 ms' },
      ],
      metrics: { 'Eviction Policy': 'allkeys-lru / volatile-lru', 'Thử ngay': 'Cache Sim ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Phil Karlton từng nói câu kinh điển: *"Trong Khoa học máy tính chỉ có 2 việc khó: đặt tên biến và xóa Cache (Cache Invalidation)"*. Hiểu sâu **Redis** và các mẫu caching phía server giúp hệ thống của bạn chịu tải gấp 50–100 lần mà không tốn hàng tỷ đồng nâng cấp Database.',
    beginnerAnalogy: {
      headline: 'Redis giống "cuốn sổ tay mở sẵn trên mặt bàn", còn Database giống "kho hồ sơ khóa kín dưới tầng hầm"!',
      story:
        '- Mỗi lần khách hỏi giá một món hàng, nếu bạn phải cầm chìa khóa chạy xuống tầng hầm mở tủ sắt (**Database SSD**) tìm hồ sơ rồi chạy lên thì mất 5 phút — 100 khách hỏi cùng lúc là bạn xỉu ngay!\n- Bạn đặt 1 cuốn sổ tay ghi sẵn giá các món bán chạy ngay trên mặt bàn (**Redis trên RAM**): khách hỏi là liếc mắt đọc ngay trong 1 giây (**Cache HIT**).\n- Nếu món đó chưa ghi trong sổ (**Cache MISS**), bạn mới chịu khó xuống hầm tìm 1 lần rồi ghi vào sổ tay kèm ghi chú *"chỉ tin trong 5 phút"* (**TTL**).\n- Còn 3 thảm họa?\n  - **Cache Stampede**: Tờ ghi giá iPhone vừa hết hạn bị xé bỏ → đúng lúc đó 50 nhân viên cùng nhìn thấy trống nên cả 50 người cùng chen nhau chạy xuống tầng hầm tìm đúng 1 tờ hồ sơ iPhone!\n  - **Cache Penetration**: Kẻ phá rối liên tục hỏi mua *"rồng 3 đầu mã -999"* vốn không hề có trong kho → nhân viên tìm sổ không thấy lại phải chạy xuống hầm tìm vô ích cả nghìn lần!\n  - **Cache Avalanche**: Tất cả 1.000 tờ ghi chú trên bàn đều bị hẹn giờ tự hủy đúng 12:00 trưa → cả cửa hàng tắc nghẽn ngay lập tức!',
      mapping: [
        { realLife: 'Cuốn sổ tay nhỏ để sẵn trên bàn làm việc', techConcept: 'Redis In-Memory Cache', meaning: 'Lưu dữ liệu hay đọc ngay trong RAM cho tốc độ phản hồi dưới 1 ms.' },
        { realLife: 'Kho hồ sơ lớn, an toàn nhưng đi lấy chậm dưới hầm', techConcept: 'Database (PostgreSQL / MySQL)', meaning: 'Nguồn lưu trữ chính bền vững (Source of Truth) trên ổ đĩa.' },
        { realLife: '50 nhân viên cùng lao xuống hầm tìm đúng 1 món vừa hết hạn', techConcept: 'Cache Stampede (Thundering Herd)', meaning: 'Hàng nghìn request MISS đồng thời 1 hot key đánh sập DB.' },
        { realLife: 'Đánh dấu "món này không có bán!" vào sổ trong 1 phút', techConcept: 'Negative Caching (Null Cache)', meaning: 'Chặn đứng tấn công Cache Penetration hỏi ID không tồn tại.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 3 chiến lược Caching phía Server phổ biến nhất',
        paragraphs: ['Tùy vào tỉ lệ Đọc/Ghi và yêu cầu độ nhất quán dữ liệu, các kỹ sư chọn một trong ba mẫu kiến trúc sau:'],
        table: {
          headers: ['Chiến lược', 'Luồng hoạt động', 'Ưu điểm', 'Nhược điểm / Lưu ý'],
          rows: [
            ['**Cache-Aside** *(Lazy Loading)*', 'Đọc: Hỏi Redis → MISS thì đọc DB → ghi Redis. Ghi: Update DB → `DEL` Redis.', 'Chỉ cache dữ liệu thực sự có người đọc; Redis chết app vẫn chạy được qua DB.', 'Lần đọc đầu bị MISS chậm; vẫn có cửa sổ siêu nhỏ (vài ms) thấy dữ liệu cũ.'],
            ['**Write-Through**', 'Khi ghi: App (hoặc tầng cache) ghi đồng bộ vào **cả Redis lẫn DB** rồi mới trả OK.', 'Cache luôn mới nhất (hầu như không bị Stale Data); đọc sau khi ghi luôn HIT.', 'Tăng độ trễ ghi (ghi 2 nơi); dễ tốn RAM chứa dữ liệu ghi xong chẳng ai đọc.'],
            ['**Write-Behind** *(Write-Back)*', 'Khi ghi: Chỉ ghi vào Redis rồi trả OK ngay! Một tiến trình nền gom theo lô xả dần xuống DB.', 'Tốc độ ghi cực khủng (phù hợp bộ đếm lượt xem, thả tim, bảng xếp hạng game).', '**Rủi ro mất dữ liệu** nếu Redis sập trước khi kịp xả xuống DB! Không dùng cho chuyển tiền.'],
          ],
        },
      },
      {
        heading: 'Cài đặt Cache-Aside chống Stampede (Mutex Lock) + chống Avalanche (Jitter)',
        paragraphs: [
          'Đoạn mã TypeScript minh họa cách kỹ sư Senior viết hàm đọc cache an toàn trên production — xử lý đủ cả Null Cache, Distributed Lock và Random Jitter:',
        ],
        code: {
          language: 'typescript',
          caption: 'getProductSafe.ts — Phòng thủ đồng thời 3 thảm họa Cache',
          content: `async function getProductSafe(id: string) {
  const key = \`product:\${id}\`;
  const cached = await redis.get(key);

  // 1. HIT (bao gồm cả marker "__NULL__" chống Cache Penetration)
  if (cached !== null) {
    return cached === '__NULL__' ? null : JSON.parse(cached);
  }

  // 2. Chống Cache Stampede: Chỉ 1 request duy nhất giành được khóa NX xuống DB
  const lockKey = \`lock:\${key}\`;
  const gotLock = await redis.set(lockKey, '1', 'PX', 3000, 'NX');

  if (!gotLock) {
    // Các request đến sau chờ 50ms rồi đọc lại từ Redis thay vì lao xuống DB
    await sleep(50);
    return getProductSafe(id);
  }

  try {
    const product = await db.products.findById(id);
    // 3. Chống Cache Avalanche: Cộng thêm Random Jitter (0..60s) vào TTL cơ sở 300s
    const ttl = product ? 300 + Math.floor(Math.random() * 60) : 60;
    await redis.set(key, product ? JSON.stringify(product) : '__NULL__', 'EX', ttl);
    return product;
  } finally {
    await redis.del(lockKey);
  }
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Big Key & Hot Key trong Redis (Đơn luồng bị nghẽn!)',
        scenario: 'Một key chứa mảng JSON khổng lồ nặng 15 MB (`Big Key`), hoặc 1 key duy nhất của ngôi sao K-Pop nhận 200.000 `GET`/giây vượt trần 1 lõi CPU của Redis (`Hot Key`).',
        impact: 'Vì luồng xử lý lệnh của Redis là **Single-Threaded**, chỉ một lệnh đọc/xóa Big Key mất 50 ms sẽ làm đóng băng toàn bộ các lệnh khác trên cùng node Redis đó!',
        mitigation: 'Chia nhỏ Big Key (dùng `HSCAN`/`UNLINK` xóa bất đồng bộ thay cho `DEL`), giới hạn kích thước value < 100 KB; với Hot Key thì đặt thêm lớp **Local In-Process Cache (L1 Cache)** ngắn 2–5 giây ngay trong RAM của App Server.',
      },
      {
        title: 'Race Condition khi vừa đọc vừa cập nhật DB & Cache',
        scenario: 'Request Đọc bị MISS đọc được giá cũ `100k` từ DB nhưng bị chậm mạng; trong lúc đó Request Ghi cập nhật DB thành `80k` và chạy `DEL cache`; sau đó Request Đọc kia mới tỉnh dậy ghi đè giá cũ `100k` vào lại Redis!',
        impact: 'Redis giữ giá sai `100k` cho tới tận khi hết TTL dù DB đã là `80k`.',
        mitigation: 'Luôn đặt TTL hữu hạn làm lưới an toàn; với dữ liệu cực nhạy cảm về nhất quán có thể dùng kỹ thuật **Delayed Double Delete** hoặc đọc luồng Binlog/CDC (Debezium) từ DB để cập nhật/xóa Redis theo đúng thứ tự tuần tự.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đặt TTL và xử lý khi RAM Redis đầy',
        junior: 'Ghi hàng triệu key vào Redis mà không đặt `TTL` (`EX`), cũng không cấu hình `maxmemory-policy` → đến một ngày đẹp trời Redis hết RAM và từ chối mọi lệnh ghi (`OOM command not allowed`) làm sập tính năng đăng nhập!',
        senior: 'Luôn tách riêng **Redis Cache** (bật `maxmemory` + chính sách đuổi `allkeys-lru` và mọi key có `TTL + Jitter`) tách biệt hoàn toàn với **Redis lưu Session / Queue** (không để cache đuổi nhầm dữ liệu phiên!).',
      },
      {
        topic: 'Khi nào nên update giá trị mới vào cache vs xóa (`DEL`) cache khi ghi?',
        junior: 'Cứ sửa DB xong là cố `SET` luôn giá trị mới vào Redis cho tiện.',
        senior: 'Ưu tiên **`Update DB → DEL Redis`** (Invalidate): tránh trường hợp 2 request ghi đồng thời ghi ngược thứ tự vào Redis gây lệch vĩnh viễn so với DB, và tránh lãng phí RAM cho những dữ liệu cập nhật liên tục nhưng ít người đọc.',
      },
    ],
    myths: [
      {
        myth: 'Redis chạy nhanh chỉ vì nó lưu dữ liệu trên RAM.',
        truth:
          'RAM là yếu tố lớn nhưng chưa đủ! Redis còn siêu nhanh nhờ: (1) Cấu trúc dữ liệu tối ưu sẵn ở tầng C (Hash, ZSet, HyperLogLog, Bitmap); (2) Mô hình I/O Multiplexing (`epoll`) đơn luồng không tốn chi phí context-switch và khóa luồng (thread lock); (3) Giao thức nhị phân/văn bản cực nhẹ RESP.',
      },
      {
        myth: 'Đã có Redis thì có thể bỏ hẳn Database quan hệ (PostgreSQL/MySQL) cho nhanh.',
        truth:
          'Dù Redis có hỗ trợ lưu đĩa RDB/AOF, nó không có ACID transaction đa bảng phức tạp, không tối ưu truy vấn lọc/join linh hoạt và chi phí RAM đắt gấp ~20 lần SSD. Redis sinh ra để **tăng tốc và bảo vệ Database**, không thay thế Database cốt lõi.',
      },
    ],
    references: [
      { label: 'Redis Docs — Key Eviction Policies (LRU / LFU)', url: 'https://redis.io/docs/latest/develop/reference/eviction/' },
      { label: 'AWS — Caching Strategies & Best Practices', url: 'https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html' },
    ],
  },
  realWorld: [
    {
      app: 'MoMo / ZaloPay / Shopee — Bảng xếp hạng & Đếm lượt xem',
      tag: 'Redis Sorted Set & Write-Behind',
      title: 'Cập nhật hàng chục nghìn lượt lắc xì / đếm lượt xem mỗi giây không làm nghẽn SQL',
      story:
        'Trong các sự kiện Tết như Lắc Xì MoMo hay Bảng xếp hạng người săn thưởng, nếu mỗi lần người dùng chạm màn hình đều chạy `UPDATE users SET score = score + 1` trên PostgreSQL thì khóa dòng (row lock) sẽ khiến DB treo cứng. Thay vào đó, hệ thống cộng điểm thẳng trên **Redis Sorted Set (`ZINCRBY`)** với tốc độ 100.000 thao tác/giây và đồng bộ định kỳ xuống Database bằng mô hình **Write-Behind**.',
      takeaway: 'Chọn đúng cấu trúc dữ liệu Redis (String, Hash, Sorted Set) + chiến lược ghi giúp gánh tải gấp trăm lần SQL thuần.',
    },
  ],
  lab: {
    summary: 'Trải nghiệm tỉ lệ Cache Hit và kịch bản hết hạn TTL trên **Cache Simulator** ở Tab ④, sau đó chạy thử các lệnh Redis chuẩn bằng `redis-cli` (hoặc Docker Redis).',
    tools: ['Cache Simulator', 'Docker / Redis', 'Terminal'],
    steps: [
      {
        title: 'Khởi chạy nhanh 1 Redis Server bằng Docker và thử lệnh SET kèm TTL',
        instruction: 'Chạy container Redis nhẹ và mở `redis-cli` để ghi 1 key có hạn sử dụng 30 giây.',
        command: 'docker run --name demo-redis -d -p 6379:6379 redis:7-alpine && docker exec -it demo-redis redis-cli SET product:16 "25000000" EX 30',
        expectedOutput: 'OK',
        tip: 'Chạy tiếp `docker exec -it demo-redis redis-cli TTL product:16` vài lần để thấy bộ đếm giây giảm dần về `-2` (hết hạn tự xóa).',
      },
      {
        title: 'Thử nghiệm khóa nguyên tử chống Cache Stampede với cờ NX',
        instruction: 'Chạy 2 lần liên tiếp lệnh `SET ... NX PX 5000` để thấy chỉ người đầu tiên lấy được khóa (`OK`), người thứ hai nhận `nil`.',
        command: 'docker exec -it demo-redis redis-cli SET lock:hot 1 NX PX 5000',
        expectedOutput: 'Lần 1: OK | Lần 2 (trong 5 giây): (nil)',
      },
    ],
    reflectionQuestions: [
      'Tại sao lệnh khóa chống Stampede bắt buộc phải gộp cả `NX` và `PX` (thời gian hết hạn) trong **cùng một lệnh nguyên tử**, thay vì chạy `SETNX` rồi mới chạy `EXPIRE`?',
      'Nếu hệ thống vừa có Redis Cache (cho sản phẩm) vừa có Redis Session (cho đăng nhập), chuyện gì xảy ra nếu đặt chung vào 1 instance Redis dùng `allkeys-lru`?',
    ],
  },
  quiz: [
    {
      id: 'm7-05-q1',
      kind: 'single',
      prompt: 'Trong chiến lược **Cache-Aside (Lazy Loading)**, khi dữ liệu sản phẩm bị thay đổi, thứ tự thao tác an toàn và phổ biến nhất là gì?',
      options: [
        'Chỉ sửa trên Redis, không cần sửa Database',
        'Cập nhật Database trước, sau đó xóa (`DEL`) key tương ứng trên Redis',
        'Xóa luôn toàn bộ Database và Redis (`FLUSHALL`)',
        'Không làm gì cả, chờ khách tự tải lại trình duyệt',
      ],
      correctIndex: 1,
      explanation: 'Cập nhật DB (Source of Truth) trước rồi `DEL` key Redis giúp tránh lỗi lệch dữ liệu do ghi đè ngược thứ tự khi có nhiều request cập nhật đồng thời.',
    },
    {
      id: 'm7-05-q2',
      kind: 'single',
      prompt: 'Thảm họa **Cache Penetration** (Xuyên thủng Cache) xảy ra trong tình huống nào?',
      options: [
        'Ổ cứng SSD của máy chủ hết dung lượng',
        'Hàng loạt request truy vấn các ID KHÔNG HỀ TỒN TẠI khiến cả Redis lẫn DB đều không có dữ liệu, mọi request đều xuyên thẳng xuống đánh sập DB',
        'Một key hot vừa hết hạn TTL',
        'Mạng Wi-Fi của người dùng bị rớt',
      ],
      correctIndex: 1,
      explanation: 'Vì ID không tồn tại nên không có gì được lưu vào Redis theo cách thông thường; giải pháp là cache giá trị rỗng ngắn hạn (Null Cache) hoặc đặt **Bloom Filter** chặn trước.',
    },
    {
      id: 'm7-05-q3',
      kind: 'incident',
      context: 'Lúc 00:00 mỗi ngày, hệ thống chạy cron job nạp sẵn 50.000 sản phẩm vào Redis với cùng một hạn sử dụng `TTL = 3600` giây. Đúng 01:00:00, CPU của PostgreSQL đột ngột vọt lên 100% và toàn bộ website sập trong 3 phút!',
      prompt: 'Đây là thảm họa gì và cách sửa đơn giản, hiệu quả nhất là gì?',
      options: [
        'Cache Penetration → Cài thêm tường lửa',
        'Cache Avalanche (Tuyết lở hết hạn đồng loạt) → Cộng thêm thời gian ngẫu nhiên (Jitter, VD: `3600 + random(0..600s)`) vào TTL của từng key',
        'SQL Injection → Dùng Prepared Statement',
        'Memory Leak → Khởi động lại server mỗi 30 phút',
      ],
      correctIndex: 1,
      explanation: 'Tất cả 50.000 key hết hạn đúng 1 tích tắc tạo cơn sóng tuyết lở đổ vào DB. Random Jitter dàn đều thời điểm hết hạn ra nhiều phút.',
    },
    {
      id: 'm7-05-q4',
      kind: 'single',
      prompt: 'Vì sao chiến lược **Write-Behind (Write-Back)** KHÔNG nên dùng cho nghiệp vụ chuyển khoản ngân hàng?',
      options: [
        'Vì Write-Behind quá chậm',
        'Vì dữ liệu mới ghi vào RAM Redis chưa kịp xả xuống Database — nếu Redis mất điện đột ngột sẽ gây mất giao dịch tiền thật!',
        'Vì Redis không lưu được số nguyên',
        'Vì Write-Behind không chạy được với HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Write-Behind đánh đổi độ bền vững (Durability) để lấy tốc độ ghi cực cao; chỉ nên dùng cho bộ đếm lượt xem, thống kê, không dùng cho dữ liệu tài chính.',
    },
    {
      id: 'm7-05-q5',
      kind: 'single',
      prompt: 'Cách nào giúp hóa giải **Cache Stampede (Thundering Herd)** khi 1 key siêu hot vừa hết hạn TTL?',
      options: [
        'Tắt hoàn toàn Redis',
        'Dùng khóa phân tán (`SET lock NX PX`) hoặc Singleflight để chỉ cho DUY NHẤT 1 request xuống DB nạp lại cache, hoặc làm mới nền trước khi hết hạn',
        'Đổi tên bảng trong PostgreSQL',
        'Tăng kích thước file JSON lên 20 MB',
      ],
      correctIndex: 1,
      explanation: 'Mutex Lock / Singleflight ngăn hàng nghìn request đồng thời cùng xuống DB tính lại 1 kết quả giống hệt nhau.',
    },
  ],
  interview: [
    {
      question: 'Giải thích cách hoạt động của **Bloom Filter** trong việc chống Cache Penetration và đặc tính sai số của nó.',
      answer:
        'Bloom Filter là cấu trúc dữ liệu mảng bit cực nhẹ dùng nhiều hàm băm để kiểm tra sự tồn tại của phần tử. Nó có tính chất vàng: nếu Bloom Filter bảo **"KHÔNG tồn tại"** thì chắc chắn 100% không có trong DB (chặn ngay tại cửa, không tốn query DB); nếu bảo **"CÓ THỂ tồn tại"** thì có tỉ lệ nhỏ dương tính giả (false positive, VD 1%) mới phải đi kiểm tra tiếp. Do đó nó triệt tiêu tới 99% cuộc tấn công Penetration với chỉ vài MB RAM!',
    },
    {
      question: 'Tại sao xóa một key khổng lồ (Big Key) trong Redis nên dùng lệnh `UNLINK` thay cho `DEL`?',
      answer:
        '`DEL` thu hồi bộ nhớ đồng bộ ngay trên luồng chính duy nhất (Main Thread) của Redis — nếu xóa một Hash/List vài triệu phần tử có thể làm treo toàn bộ Redis hàng trăm mili-giây. Lệnh `UNLINK` chỉ gỡ tham chiếu key tức thì trong O(1) rồi giao việc giải phóng RAM cho một **background thread** xử lý ngầm, không gây giật lag.',
    },
  ],
  deliverable: {
    title: 'Thiết kế lớp Redis Caching chống 3 thảm họa cho API Xem chi tiết Flash Sale',
    brief: `API \`GET /api/flash-sales/:id\` nhận 30.000 request/giây trong giờ vàng. Giá và số lượng tồn kho hiển thị cho phép trễ tối đa 10 giây (còn lúc bấm Đặt hàng thật sẽ trừ kho nguyên tử riêng).
Hãy thiết kế:
1) Cấu trúc Key & giá trị TTL (kèm chống Avalanche)
2) Cơ chế chống Stampede cho 5 sản phẩm siêu hot (Hot Key)
3) Cơ chế chống Penetration khi bot quét ID ngẫu nhiên
4) Cấu hình \`maxmemory-policy\` phù hợp cho Redis Cache.`,
    rubric: [
      '25% Thiết kế key rõ ràng (VD: `fs:detail:{id}`) và TTL có Random Jitter (VD: `10s + random(0..5s)`)',
      '30% Đề xuất giải pháp chống Stampede/Hot Key (Mutex Lock / Background Pre-warming hoặc Local L1 Cache 2s trên App)',
      '25% Đề xuất chống Penetration bằng Null Cache ngắn hạn hoặc Bloom Filter / validate format ID sớm',
      '20% Chọn đúng `allkeys-lru` (hoặc `allkeys-lfu`) và tách riêng cụm Redis Cache với Redis Session/Queue',
    ],
    sampleSolution: `- **1) Key & TTL:** \`fs:detail:{id}\`, giá trị lưu JSON rút gọn (< 5 KB). Đặt \`TTL = 10 + random(0..5)\` giây (Jitter chống Avalanche).\n- **2) Chống Stampede & Hot Key:** Với 5 sản phẩm siêu hot, chạy worker nền tự động làm mới cache mỗi 8 giây (luôn trước khi TTL 10–15s hết hạn → không bao giờ bị MISS!). Kết hợp Local In-Memory Cache 2 giây trên từng App Server để tránh 30k req/s đánh dồn 1 node Redis.\n- **3) Chống Penetration:** Validate định dạng ID ngay tại tầng API; nạp danh sách ID Flash Sale hợp lệ vào **Bloom Filter** (hoặc cache giá trị \`"__NULL__"\` trong 30 giây nếu không có trong DB).\n- **4) Quản lý RAM:** Tách cụm Redis Cache riêng, cấu hình \`maxmemory\` (70% RAM máy) và \`maxmemory-policy allkeys-lfu\` (giữ các key được hỏi nhiều nhất).`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Nếu toàn bộ cụm Redis Cache đột ngột bị restart mất trắng toàn bộ dữ liệu trong giờ cao điểm (Cold Cache), chuyện gì sẽ xảy ra với Database và bạn cứu hệ thống thế nào?',
      expectedPoints: 'Tỉ lệ Cache Hit rơi từ 99% về 0% gây cơn bão truy vấn đổ thẳng xuống DB (Cold Start Avalanche). Cần: (1) Bật Circuit Breaker / Rate Limit bảo vệ DB không bị sập hẳn; (2) Chạy script **Cache Warming** nạp trước top hot keys theo tốc độ kiểm soát; (3) Triển khai Redis High Availability (Sentinel / Cluster có Replica) để không mất trắng cache khi 1 node chết.',
    },
    {
      role: 'Tech Lead',
      question: 'Tại sao không nên cache kết quả kiểm tra **số dư ví tiền** hay **tồn kho lúc thanh toán thật** bằng Cache-Aside có TTL 60 giây?',
      expectedPoints: 'Vì Cache-Aside chấp nhận độ trễ đồng bộ (Eventual Consistency). Với tồn kho thanh toán thật hoặc số dư ví, dữ liệu cũ vài giây sẽ dẫn đến **bán quá tồn kho (Overselling)** hoặc **rút tiền âm (Double Spending)**! Các thao tác tài chính phải đọc/trừ nguyên tử trực tiếp trên Database transaction (hoặc Lua script nguyên tử trên Redis cho kho Flash Sale có đồng bộ chặt).',
    },
  ],
};

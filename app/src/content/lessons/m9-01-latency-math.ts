import type { Lesson } from '../../types';

export const m9_01_latency_math: Lesson = {
  slug: 'm9-01-latency-math',
  module: 9,
  order: 1,
  code: '9.1',
  title: 'Latency, Băng thông & Napkin Math',
  subtitle: 'Hiểu rạch ròi độ trễ (Latency) vs lưu lượng (Throughput), giới hạn tốc độ ánh sáng trong cáp quang, vì sao trung bình nói dối (p50/p95/p99) và kỹ năng ước lượng nhanh trên giấy ăn.',
  minutes: 22,
  level: 'intermediate',
  simulator: 'waterfall-latency',
  practicalGoal: {
    goal: 'Đọc đúng biểu đồ hiệu năng bằng phân vị p50/p95/p99, chẩn đoán ngay độ trễ do khoảng cách vật lý hay do backend, và tự tính nhẩm QPS, băng thông (Mbps), dung lượng lưu trữ cho một hệ thống web trong 2 phút.',
    applications: [
      {
        situation: 'App bán hàng bị khách phàn nàn "bấm thanh toán xoay mãi", nhưng dashboard báo Average Latency chỉ 60ms',
        howYouUseIt: 'Mở ngay biểu đồ p95/p99 thay vì Average để phát hiện 2% request bị khóa bảng DB mất 5 giây và truy vết đúng truy vấn gây nghẽn.',
      },
      {
        situation: 'Chuẩn bị chiến dịch Flash Sale 11.11 dự kiến 3 triệu người dùng cùng săn voucher lúc 0h',
        howYouUseIt: 'Dùng công thức Napkin Math quy đổi DAU → Avg QPS → Peak QPS (×10) → Băng thông egress (Mbps) để pre-warm server và CDN trước giờ G.',
      },
      {
        situation: 'Khách tại Việt Nam truy cập web chạy trên server đặt ở Mỹ thấy giật dù đã nâng cấp CPU gấp đôi',
        howYouUseIt: 'Đo TTFB bằng `curl.exe` để chứng minh 200ms đến từ giới hạn cáp quang xuyên Thái Bình Dương, từ đó chuyển Origin/CDN Edge về Việt Nam hoặc Singapore.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'DevOps / SRE', 'System Architect'],
  },
  outcomes: [
    'Phân biệt chính xác Latency (độ trễ), Bandwidth (băng thông tối đa) và Throughput (lưu lượng thực tế)',
    'Tính được giới hạn vật lý tối thiểu của RTT theo khoảng cách cáp quang (HN ↔ SG ≈ 35ms, HN ↔ Mỹ ≈ 200ms) và chi phí nhiều vòng khứ hồi (Chatty API)',
    'Giải thích vì sao Average che giấu lỗi nghiêm trọng, đọc chuẩn p50/p95/p99 và tính được hiện tượng Tail Latency Amplification',
    'Thực hiện Back-of-the-envelope (Napkin Math) ước lượng QPS, Peak QPS, băng thông (MB/s → Mbps) và dung lượng lưu trữ trong 2 phút',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Người dùng Hà Nội', sublabel: 'Gói tin xuất phát', x: 130, y: 230 },
    { id: 'isp', kind: 'isp', label: 'Cáp quang biển', sublabel: 'v ≈ 200.000 km/s', x: 340, y: 230 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Edge VN', sublabel: '~100 km • RTT ~8ms', x: 500, y: 100 },
    { id: 'sg', kind: 'server', label: 'Server Singapore', sublabel: '~2.200 km • RTT ~35ms', x: 660, y: 130 },
    { id: 'us', kind: 'server', label: 'Server Mỹ (US-West)', sublabel: '~13.000 km • RTT ~200ms', x: 660, y: 355 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'p50: 15ms • p99: 5.000ms', x: 860, y: 130 },
  ],
  edges: [
    { from: 'client', to: 'isp', label: 'Mạng nội địa (~5ms)' },
    { from: 'isp', to: 'cdn', label: '~8ms RTT' },
    { from: 'isp', to: 'sg', label: '~35ms RTT' },
    { from: 'isp', to: 'us', label: '~200ms RTT', dashed: true },
    { from: 'sg', to: 'db', label: 'SQL Query' },
  ],
  steps: [
    {
      title: 'Vấn đề: "Nâng gói mạng lên 1 Gbps rồi sao chơi game server Mỹ vẫn lag 200ms?"',
      shortTitle: 'Bẫy băng thông',
      phase: 'problem',
      body: 'Rất nhiều người mới nghĩ nâng gói mạng từ 100 Mbps lên **1 Gbps** sẽ khiến độ trễ (ping) giảm đi 10 lần. Thực tế, **Bandwidth (Băng thông)** chỉ là độ rộng của đường ống — giúp tải file phim 4 GB nhanh hơn. Còn **Latency (Độ trễ)** là thời gian 1 gói tin nhỏ đi từ Hà Nội sang Mỹ rồi quay về, hoàn toàn không phụ thuộc vào việc đường ống rộng đến đâu khi mạng chưa bị nghẽn.',
      callouts: [
        {
          kind: 'myth',
          title: 'Hiểu lầm kinh điển',
          text: 'Băng thông lớn ≠ độ trễ nhỏ. Đường cao tốc mở rộng từ 2 làn lên 12 làn vẫn không giúp một chiếc xe chạy 120 km/h đi từ Hà Nội vào TP.HCM nhanh hơn 1 giây nào!',
        },
      ],
      visibleNodes: ['client', 'isp', 'us'],
      highlight: ['client', 'isp', 'us'],
      packets: [
        { from: 'client', to: 'isp', type: 'request', label: 'Ping 64 bytes' },
        { from: 'isp', to: 'us', type: 'request', label: '13.000 km cáp quang (~100ms)' },
        { from: 'us', to: 'isp', type: 'response', label: 'Pong lượt về (+100ms)' },
        { from: 'isp', to: 'client', type: 'response', label: 'Tổng RTT ≈ 200ms' },
      ],
      metrics: { 'Băng thông gói cước': '1 Gbps (rất rộng)', 'RTT Hà Nội ↔ Mỹ': '≈ 200ms (không đổi!)' },
    },
    {
      title: 'Giới hạn vật lý: Ánh sáng trong cáp quang chỉ chạy ~200.000 km/s',
      shortTitle: 'Cáp quang',
      phase: 'setup',
      body: 'Ánh sáng trong chân không đi 300.000 km/s, nhưng khi đi trong lõi thủy tinh cáp quang (chiết suất n ≈ 1.5), tốc độ giảm còn **≈ 200.000 km/s**. Thêm việc tuyến cáp biển đi vòng vèo và dừng tại hàng chục router trung gian, cứ **1.000 km khứ hồi tốn ít nhất 12–15ms**. Vì vậy đặt server ở **Singapore** (~2.200 km) kéo RTT xuống còn **~35ms**, còn **CDN Edge tại Việt Nam** chỉ mất **~8ms**!',
      visibleNodes: ['client', 'isp', 'cdn', 'sg', 'us'],
      highlight: ['cdn', 'sg'],
      packets: [
        { from: 'client', to: 'isp', type: 'request', label: 'GET /api/feed' },
        { from: 'isp', to: 'cdn', type: 'response', label: 'CDN Edge VN: ~8ms' },
        { from: 'isp', to: 'sg', type: 'request', label: 'HN → SG (~17ms)' },
        { from: 'sg', to: 'isp', type: 'response', label: 'SG → HN (~18ms)' },
      ],
      metrics: { 'CDN VN': '≈ 8ms', 'HN ↔ Singapore': '≈ 35ms', 'HN ↔ Mỹ': '≈ 200ms' },
    },
    {
      title: 'Chi phí ẩn chết người của "nhiều vòng khứ hồi" (Chatty API)',
      shortTitle: 'Chatty RTT',
      phase: 'problem',
      body: 'Một lần RTT = 200ms nghe có vẻ ngắn, nhưng một trang web thực tế không chỉ gửi 1 gói tin! Nếu phải làm **1 vòng TCP + 1 vòng TLS + 5 API gọi nối tiếp nhau** (mỗi API chờ API trước xong mới gọi) tới server Mỹ, tổng cộng tốn **7 RTT × 200ms = 1.400ms** chỉ cho thời gian tín hiệu bay trên dây — chưa tính lấy 1 mili-giây xử lý CPU hay truy vấn Database!',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng tối ưu mạng',
          text: 'Muốn giảm độ trễ cảm nhận nhanh nhất: (1) Đưa server/CDN lại gần người dùng để giảm RTT, và (2) Giảm số vòng khứ hồi nối tiếp bằng HTTP/2 multiplexing, giữ kết nối Keep-Alive và gom API hợp lý.',
        },
      ],
      visibleNodes: ['client', 'isp', 'us'],
      highlight: ['client', 'us'],
      packets: [
        { from: 'client', to: 'us', type: 'syn', label: '1. TCP + TLS (2 RTT = 400ms)' },
        { from: 'client', to: 'us', type: 'request', label: '2. 5 API gọi nối tiếp (1.000ms)' },
        { from: 'us', to: 'client', type: 'error', label: 'Tổng chờ trên dây: 1.4 giây!' },
      ],
      metrics: { 'Số vòng khứ hồi': '7 RTT nối tiếp', 'Thời gian bay thuần': '1.400ms' },
    },
    {
      title: 'Bẫy thống kê: Vì sao "Độ trễ trung bình" (Average) luôn nói dối?',
      shortTitle: 'Bẫy Average',
      phase: 'problem',
      body: 'Giả sử API của bạn phục vụ 100 request: **99 request đầu** chạy cực mượt hết đúng **20ms**, nhưng **1 request cuối** bị khóa bảng trong Database mất **5.000ms** (5 giây). Nếu bạn tính trung bình cộng: `(99 × 20 + 5.000) / 100 = 69.8ms`. Nhìn dashboard báo "Trung bình 70ms", cả team vỗ tay khen hệ thống nhanh — trong khi thực tế cứ 100 lượt bấm lại có 1 khách bị treo màn hình 5 giây!',
      visibleNodes: ['client', 'isp', 'sg', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'sg', to: 'db', type: 'request', label: '99 query bình thường: 20ms' },
        { from: 'sg', to: 'db', type: 'error', label: '1 query dính lock: 5.000ms!' },
        { from: 'db', to: 'sg', type: 'response', label: 'Average = 70ms (che giấu lỗi!)' },
      ],
      metrics: { '99 req nhanh': '20ms', '1 req kẹt lock': '5.000ms', 'Average đánh lừa': '69.8ms' },
    },
    {
      title: 'Cách đo chuẩn kỹ sư: Đọc phân vị p50, p95 và p99 (Percentiles)',
      shortTitle: 'p50 / p95 / p99',
      phase: 'solution',
      body: 'Thay vì dùng Average, kỹ sư sắp xếp toàn bộ 100 request từ nhanh nhất đến chậm nhất rồi cắt theo mốc phần trăm: **p50 (trung vị)** là mốc 50% request nhanh hơn (= 20ms); **p95** là mốc 95% nhanh hơn; **p99** là mốc 99% nhanh hơn và **1% chậm nhất** vượt qua (= 5.000ms). Chỉ cần liếc thấy **p50 = 20ms nhưng p99 = 5.000ms**, bạn biết ngay hệ thống đang có sự cố đuôi chậm (Tail Latency)!',
      callouts: [
        {
          kind: 'good',
          title: 'Vì sao khách VIP hay dính p99?',
          text: 'Những người hay rơi vào nhóm 1% chậm nhất thường là khách hàng quan trọng nhất: tài khoản có giỏ hàng lớn, lịch sử đơn hàng nhiều năm hoặc doanh nghiệp có hàng nghìn nhân viên khiến câu SQL quét nhiều dữ liệu nhất!',
        },
      ],
      visibleNodes: ['client', 'isp', 'sg', 'db'],
      highlight: ['sg', 'db'],
      packets: [
        { from: 'sg', to: 'db', type: 'request', label: 'Đo bằng Histogram' },
        { from: 'db', to: 'sg', type: 'response', label: 'p50: 20ms | p95: 45ms | p99: 5.000ms' },
        { from: 'sg', to: 'client', type: 'event', label: 'Cảnh báo SRE ngay khi p99 > 500ms!' },
      ],
      metrics: { 'p50 (Trung vị)': '20ms', 'p95': '45ms', 'p99 (Đuôi chậm)': '5.000ms' },
    },
    {
      title: 'Tail Latency Amplification: Khi 1% chậm hóa thành 18% người dùng bị lag!',
      shortTitle: 'Khuếch đại p99',
      phase: 'problem',
      body: 'Trong kiến trúc Microservices, để vẽ xong 1 trang chủ Shopee, Gateway phải gọi song song **20 service con** (gợi ý, giỏ hàng, voucher, tồn kho...). Dù mỗi service rất tốt với p99 = 1 giây (99% nhanh), xác suất **cả 20 service đều nhanh** chỉ còn `0.99²⁰ ≈ 81.8%`. Nghĩa là tới **18.2% người dùng** (gần 1 trên 5 người!) sẽ phải đợi ít nhất 1 giây vì chỉ cần 1 service chậm là cả trang phải chờ!',
      visibleNodes: ['client', 'sg', 'db'],
      highlight: ['sg', 'db'],
      packets: [
        { from: 'client', to: 'sg', type: 'request', label: '1 trang chủ gọi 20 service' },
        { from: 'sg', to: 'db', type: 'error', label: 'Chỉ 1/20 service rơi vào p99 (1s)' },
        { from: 'sg', to: 'client', type: 'error', label: '18.2% user bị chậm theo!' },
      ],
      metrics: { 'Số service fan-out': '20 service', 'Tỷ lệ user dính chậm': '1 − 0.99²⁰ = 18.2%' },
    },
    {
      title: 'Napkin Math Phần 1: Quy đổi DAU sang Avg QPS & Peak QPS trong 30 giây',
      shortTitle: 'Tính QPS',
      phase: 'solution',
      body: 'Trước khi thuê server, hãy ước lượng tải trên giấy ăn bằng con số vàng: **1 ngày có 86.400 giây ≈ 10⁵ giây (100.000 giây)**. Ví dụ app có **1 triệu DAU** (người dùng hoạt động/ngày), mỗi người gọi **20 API/ngày** → tổng **20 triệu request/ngày**. Chia cho `10⁵` giây → **Avg QPS ≈ 200 req/s**. Nhưng người dùng không truy cập đều lúc 3 giờ sáng! Giờ cao điểm (Peak) gấp **3–5×** (Flash Sale gấp 10–30×) → **Peak QPS ≈ 1.000 req/s**.',
      visibleNodes: ['client', 'isp', 'sg'],
      highlight: ['sg'],
      packets: [
        { from: 'client', to: 'isp', type: 'request', label: '20 triệu req / ngày' },
        { from: 'isp', to: 'sg', type: 'request', label: 'Avg ≈ 200 req/s | Peak ≈ 1.000 req/s' },
      ],
      metrics: { '1 ngày làm tròn': '≈ 10⁵ giây', 'Avg QPS': '≈ 200 req/s', 'Peak QPS (×5)': '≈ 1.000 req/s' },
    },
    {
      title: 'Napkin Math Phần 2: Tính Băng thông và bẫy chết người MB/s vs Mbps',
      shortTitle: 'MB/s vs Mbps',
      phase: 'solution',
      body: 'Với Peak QPS = **1.000 req/s**, nếu mỗi API JSON trả về **10 KB**, lưu lượng dữ liệu đầu ra (egress) là `1.000 × 10 KB = 10.000 KB/s = 10 MB/s` (MegaByte/giây). Đừng dừng ở đây! Hạ tầng mạng, card mạng và gói cước ISP luôn đo bằng **bit/giây** (`1 Byte = 8 bits`). Nhân 8 lên ta được **80 Mbps** (Megabit/giây). Quên nhân 8 là bạn đang đánh giá thấp tải mạng đi đúng **8 lần**!',
      callouts: [
        {
          kind: 'changed',
          title: 'Quy ước chữ hoa / chữ thường sống còn',
          text: '`B` viết HOA = Byte (dung lượng file, RAM). `b` viết thường = bit (băng thông mạng). Luôn đổi `MB/s × 8 = Mbps` (thực tế nhân 10 để trừ hao overhead gói tin TCP/TLS)!',
        },
      ],
      visibleNodes: ['client', 'isp', 'cdn', 'sg'],
      highlight: ['isp', 'sg'],
      packets: [
        { from: 'sg', to: 'isp', type: 'response', label: '1.000 req/s × 10 KB = 10 MB/s' },
        { from: 'isp', to: 'client', type: 'response', label: '× 8 bits = 80 Mbps egress' },
      ],
      metrics: { 'Lưu lượng Byte': '10 MB/s', 'Băng thông mạng': '80 Mbps (×8)', 'Dự phòng an toàn': '≈ 100 Mbps' },
    },
    {
      title: 'Tóm tắt: 3 trụ cột hiệu năng mọi kỹ sư phải nắm trước khi viết code',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Để xây hệ thống web nhanh và bền bỉ: **(1)** Tôn trọng giới hạn vật lý — đưa CDN/Origin gần người dùng và giảm số RTT nối tiếp; **(2)** Đo lường bằng **p50/p95/p99** (Histogram) và chống Tail Latency Amplification; **(3)** Luôn làm **Napkin Math** (Peak QPS, Mbps, Storage) trước khi chốt kiến trúc và thuê hạ tầng.',
      visibleNodes: ['client', 'isp', 'cdn', 'sg', 'db'],
      highlight: ['cdn', 'sg'],
      packets: [
        { from: 'client', to: 'cdn', type: 'request', label: 'Ảnh/JS ở CDN (~8ms)' },
        { from: 'client', to: 'sg', type: 'request', label: 'API ở SG (~35ms)' },
        { from: 'sg', to: 'client', type: 'response', label: 'p99 < 200ms • Đủ băng thông Peak' },
      ],
      metrics: { 'Mục tiêu API tốt': 'p99 < 200ms', 'Hệ số đổi bit': '1 Byte = 8 bits', '1 ngày': '≈ 10⁵ giây' },
    },
  ],
  theory: {
    intro:
      'Hiệu năng không phải là cảm giác "thấy nhanh nhanh" mà là khoa học chính xác dựa trên vật lý đường truyền, xác suất thống kê và toán học dung lượng. Nắm vững Latency vs Throughput, phân vị p50/p95/p99 và Napkin Math giúp bạn thiết kế đúng ngay trên giấy trước khi tốn hàng nghìn đô la tiền server.',
    beginnerAnalogy: {
      headline: 'Latency, Bandwidth, Throughput và p99 giống hệt tuyến cao tốc Hà Nội – Hải Phòng!',
      story:
        '- **Bandwidth (Băng thông)** là **số làn đường thiết kế** của cao tốc: mở từ 2 làn lên 8 làn giúp đường chứa được nhiều xe song song hơn.\n- **Throughput (Lưu lượng thực tế / QPS)** là **số xe thực sự đi qua trạm thu phí mỗi giây** ở thời điểm hiện tại — không bao giờ vượt quá sức chứa của số làn đường, và có thể bị giảm nếu trạm thu phí xử lý chậm.\n- **Latency (Độ trễ / RTT)** là **thời gian 1 chiếc xe chạy hết 105 km từ Hà Nội đến Hải Phòng**: dù cao tốc có 100 làn, chiếc xe chạy tốc độ giới hạn 120 km/h vẫn phải mất gần 1 tiếng, không thể đi hết trong 1 phút!\n- **Chatty RTT** là việc bạn phải chạy qua chạy lại 7 chuyến chỉ để chở 7 bức thư nhỏ thay vì gom tất cả lên 1 chuyến xe.\n- **Tail Latency (p99)** là câu chuyện trạm thu phí: 99 xe qua thẻ ETC mất 3 giây, nhưng 1 xe gặp lỗi barie bị kẹt cứng 10 phút. Báo cáo "trung bình 9 giây" trông hoàn hảo, nhưng 1% tài xế bị kẹt đang bấm còi inh ỏi và đánh giá 1 sao!',
      mapping: [
        { realLife: 'Thời gian 1 xe đi hết quãng đường', techConcept: 'Latency / RTT (ms)', meaning: 'Độ trễ khứ hồi của 1 gói tin, bị khóa cứng bởi tốc độ ánh sáng trong cáp quang.' },
        { realLife: 'Số làn đường tối đa của cao tốc', techConcept: 'Bandwidth (Mbps / Gbps)', meaning: 'Dung lượng truyền tải tối đa lý thuyết trên mỗi giây của đường dây.' },
        { realLife: 'Số xe thực tế qua trạm mỗi giây', techConcept: 'Throughput / QPS (req/s)', meaning: 'Số request hệ thống thực sự xử lý thành công trong một đơn vị thời gian.' },
        { realLife: 'Chạy 7 chuyến nối tiếp chở 7 lá thư', techConcept: 'Chatty API / Serial RTT', meaning: 'Gọi nhiều request nối tiếp làm tổng độ trễ bị nhân lên theo số vòng khứ hồi.' },
        { realLife: '1% xe đen đủi nhất kẹt barie 10 phút', techConcept: 'Tail Latency (p99 / p99.9)', meaning: 'Ngưỡng thời gian mà 99% request nhanh hơn và 1% chậm nhất bị vượt quá.' },
      ],
    },
    sections: [
      {
        heading: '1. Bản chất vật lý: Latency vs Bandwidth vs Throughput',
        paragraphs: [
          'Nhiều kỹ sư mới thường đánh đồng 3 khái niệm này, dẫn đến việc ném tiền sai chỗ khi tối ưu hiệu năng. **Latency** đo **thời gian** (ms, µs) để một đơn vị công việc hoàn thành từ đầu đến cuối.',
          'Trong mạng Internet, một gói tin đi qua 4 thành phần độ trễ: **Propagation Delay** (thời gian tín hiệu ánh sáng bay qua chiều dài cáp quang), **Transmission Delay** (thời gian đẩy toàn bộ kích thước gói tin lên đường truyền = Kích thước / Băng thông), **Processing Delay** (router đọc header, kiểm tra bảng định tuyến) và **Queuing Delay** (thời gian gói tin đứng xếp hàng chờ ở router khi mạng nghẽn).',
          'Với API trả về JSON nhỏ (2–20 KB), **Transmission Delay** trên mạng 100 Mbps chỉ khoảng 0.2–1.6ms — gần như không đáng kể! Phần chi phối tuyệt đối chính là **Propagation Delay** (khoảng cách địa lý) và **Queuing/Server Processing Delay**. Ngược lại, khi tải video 4K hoặc backup database 50 GB, **Bandwidth** mới trở thành nút thắt quyết định tổng thời gian tải.',
        ],
        bullets: [
          'Muốn giảm độ trễ cho API nhỏ: giảm khoảng cách vật lý (CDN Edge, multi-region), giảm số vòng khứ hồi (HTTP/2, HTTP/3 0-RTT, Keep-Alive, gom batch) và tối ưu truy vấn DB/Cache.',
          'Muốn tăng Throughput (QPS): mở rộng ngang nhiều server sau Load Balancer, dùng nén Gzip/Brotli để giảm kích thước gói tin, và nâng băng thông đường truyền.',
        ],
      },
      {
        heading: '2. Bảng "Những con số vàng mọi lập trình viên cần thuộc"',
        paragraphs: [
          'Dựa trên bảng kinh điển của Jeff Dean (Google Fellow) được cập nhật cho phần cứng NVMe và hạ tầng mạng châu Á hiện đại, hãy nhìn sự chênh lệch theo bậc độ lớn (orders of magnitude) giữa CPU, RAM, SSD và cáp quang. Nếu quy đổi `1 nano-giây = 1 giây ngoài đời thật`, việc đọc RAM giống như chờ một tách trà, còn gọi một API xuyên Thái Bình Dương tới Mỹ giống như chờ... 6 năm!',
        ],
        table: {
          headers: ['Thao tác phần cứng / mạng', 'Thời gian thực tế', 'Quy đổi trực quan (1 ns = 1 giây)', 'Ý nghĩa thiết kế hệ thống'],
          rows: [
            ['Đọc L1 Cache CPU', '≈ 1 ns', '1 giây', 'Dữ liệu nằm ngay sát nhân xử lý CPU.'],
            ['Đọc RAM chính (Main Memory)', '≈ 100 ns', '1.5 phút', 'Nhanh hơn ổ cứng 1.000 lần — lý do Redis/Cache cực nhanh.'],
            ['Đọc ngẫu nhiên 4 KB từ NVMe SSD', '≈ 100 µs (0.1 ms)', '1.1 ngày', 'Rất nhanh so với HDD cũ (10ms), nhưng vẫn chậm hơn RAM 1.000×.'],
            ['Gửi gói tin trong cùng Data Center', '≈ 0.5 ms', '6 ngày', 'Microservices nên đặt trong cùng một Region/AZ.'],
            ['RTT Hà Nội ↔ TP.HCM', '≈ 25 – 35 ms', '1 năm', 'Giới hạn cáp trục Bắc – Nam (~1.700 km).'],
            ['RTT Hà Nội ↔ Singapore', '≈ 35 – 45 ms', '1.3 năm', 'Lựa chọn cân bằng tốt cho Cloud Region gần Việt Nam.'],
            ['RTT Hà Nội ↔ Mỹ (US-West)', '≈ 180 – 220 ms', '6 năm!', 'Tuyệt đối tránh đặt Origin/DB chính ở Mỹ nếu 95% user ở VN.'],
          ],
        },
      },
      {
        heading: '3. Thống kê hiệu năng: Tại sao phải đo p50, p95, p99 và chống Tail Latency Amplification?',
        paragraphs: [
          'Độ trễ trong hệ thống web **không bao giờ tuân theo phân phối chuẩn (hình chuông đối xứng)**. Nó luôn bị lệch phải (long-tail distribution): phần lớn request nằm gọn trong 10–40ms, nhưng luôn có một chiếc đuôi kéo dài tới vài giây do Garbage Collection pause, CPU bị hàng xóm chiếm dụng trên cloud (noisy neighbor), mất gói TCP phải truyền lại, hoặc một câu SQL khóa bảng.',
          'Vì vậy, **Average (trung bình cộng)** bị bóp méo và giấu nhẹm nhóm người dùng đau khổ nhất. Thay vào đó, mọi hệ thống quan sát hiện đại (Prometheus, Datadog, Grafana) đo bằng **Histogram** để tính phân vị: **p50** phản ánh trải nghiệm điển hình, **p95** phản ánh ngưỡng bắt đầu khó chịu, và **p99 / p99.9** phơi bày sự cố đuôi chậm.',
          'Nguy hiểm hơn, khi một trang gọi song song `N` microservice (fan-out), xác suất dính ít nhất 1 service chậm tuân theo công thức `1 − (0.99)ᴺ`: với `N = 10` là **9.6%**, `N = 20` là **18.2%**, và `N = 100` lên tới **63.4%**!',
        ],
        bullets: [
          'Giảm fan-out đồng bộ: dùng BFF/Cache tổng hợp sẵn dữ liệu thay vì gọi chéo 20 microservice theo thời gian thực.',
          'Áp dụng **Hedged Requests** (Google đề xuất trong bài báo The Tail at Scale): nếu request chính chưa trả về sau ngưỡng p95 (chỉ tốn thêm ~5% lưu lượng), tự động gửi thêm 1 bản sao dự phòng tới replica khác và lấy kết quả nào về trước (chỉ áp dụng cho thao tác đọc idempotent!).',
          'Đặt Timeout chặt + Circuit Breaker + Degradation (nếu service gợi ý chậm quá 150ms thì ẩn mục gợi ý thay vì treo cả trang chủ).',
        ],
      },
      {
        heading: '4. Bộ công thức Napkin Math chuẩn cho phỏng vấn & vận hành thực tế',
        paragraphs: [
          'Napkin Math (Back-of-the-envelope estimation) không yêu cầu bạn tính chính xác tới chữ số thập phân thứ 3; mục tiêu là **đúng bậc độ lớn** (100 Mbps hay 10 Gbps? 1 server hay 50 server?) trong vòng 2 phút để kịp loại bỏ những phương án kiến trúc bất khả thi. Chỉ cần thuộc lòng 4 nhóm quy đổi dưới đây là bạn có thể tính nhanh 90% bài toán System Design:',
        ],
        code: {
          language: 'text',
          caption: 'Sổ tay Napkin Math — 4 bước tính nhẩm QPS, Băng thông, RAM Cache và Storage',
          content: `1) Mốc thời gian làm tròn (dễ chia nhẩm):
   1 ngày  = 86.400 giây   ≈ 10⁵ giây (100.000 giây)
   1 tháng = 2.592.000 s   ≈ 2.5 × 10⁶ giây
   1 năm   = 31.536.000 s  ≈ 3 × 10⁷ giây

2) Lưu lượng (QPS — Queries Per Second):
   1 triệu req/ngày  = 10⁶ / 86.400 ≈ 11.6 req/s (nhẩm nhanh: ~10–12 req/s)
   Avg QPS           = (DAU × số request mỗi user/ngày) / 10⁵
   Peak QPS          = Avg QPS × 3 đến 5 (ngày thường) | × 10 đến 30 (Flash Sale)

3) Băng thông đầu ra (Egress Bandwidth — LUÔN NHÂN 8 ĐỔI BYTE → BIT!):
   Ví dụ: Peak 1.000 req/s × 25 KB/req = 25.000 KB/s = 25 MB/s
   Đổi sang Mbps: 25 MB/s × 8 = 200 Mbps (dự phòng overhead TCP/TLS ×1.25 ≈ 250 Mbps)

4) Dung lượng lưu trữ & RAM Cache (quy tắc 80/20):
   Storage 1 năm = (Số bản ghi mới/ngày × Kích thước/bản ghi) × 365 × Hệ số Replica (thường ×3)
   RAM Cache     = 20% dữ liệu nóng (hot data) tạo ra 80% lưu lượng đọc trong 1 ngày`,
        },
      },
      {
        heading: '5. Quy trình 3 bước chẩn đoán nhanh khi web bị báo "chậm"',
        paragraphs: [
          'Khi nhận được ticket "Trang sản phẩm bị chậm", sai lầm lớn nhất là đoán mò rồi nâng cấp phần cứng. Hãy dùng quy trình phân rã thời gian (Latency Breakdown) để khoanh vùng đúng nút thắt chỉ trong 5 phút:',
        ],
        bullets: [
          '**Bước 1 — Tách Network vs Server (đo TTFB bằng `curl.exe` hoặc DevTools Network):** Nếu `tcp + tls` chiếm 400ms còn thời gian server xử lý chỉ 20ms → vấn đề ở khoảng cách địa lý/không có CDN/mất kết nối Keep-Alive, KHÔNG phải ở code backend.',
          '**Bước 2 — Tách p50 vs p99 trên server:** Nếu p50 cũng chậm (ví dụ 800ms) → lỗi toàn cục như thiếu index DB, N+1 query hoặc CPU bão hòa. Nếu p50 nhanh (20ms) nhưng p99 chậm (3.000ms) → điều tra lock DB, GC pause, connection pool cạn hoặc third-party API chập chờn.',
          '**Bước 3 — Kiểm tra tỷ lệ Đọc/Ghi và Napkin Math:** Đối chiếu băng thông thực tế với giới hạn card mạng (1 Gbps / 10 Gbps) và IOPS ổ đĩa để quyết định thêm Cache, Read Replica hay chuyển tài nguyên tĩnh ra CDN.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Tail Latency Amplification trong cây gọi Microservices sâu',
        scenario: 'Trang chi tiết đơn hàng gọi song song 25 microservice con; mỗi service đều cam kết SLO rất đẹp là p99 = 500ms.',
        impact: 'Xác suất tất cả 25 service cùng nhanh chỉ còn `0.99²⁵ ≈ 77.8%`. Có tới **22.2% lượt tải trang** bị chậm trên 500ms — phá vỡ hoàn toàn trải nghiệm khách hàng!',
        mitigation: 'Giảm số lời gọi đồng bộ (dùng caching tầng tổng hợp hoặc dữ liệu phi chuẩn hóa), đặt timeout chặt + fallback UI, và áp dụng Hedged Requests cho các lệnh đọc không thay đổi trạng thái.',
      },
      {
        title: 'Nhầm lẫn MB/s (MegaByte) và Mbps (Megabit) khi thuê đường truyền',
        scenario: 'Hệ thống video/ảnh có lưu lượng đỉnh 150 MB/s. Đội hạ tầng thấy server có port mạng 1 Gbps (1.000 Mbps) nghĩ rằng 150 < 1.000 là quá dư dả.',
        impact: '150 MB/s thực chất bằng **1.200 Mbps** (vượt quá 1 Gbps)! Card mạng bão hòa 100%, gói tin TCP bị drop hàng loạt làm RTT nhảy vọt từ 30ms lên 3.000ms.',
        mitigation: 'Luôn chuẩn hóa đơn vị về `Mbps` (`MB/s × 8`), cộng thêm 25–30% overhead cho header TCP/IP/TLS, và đặt cảnh báo khi mức sử dụng băng thông vượt 70%.',
      },
      {
        title: 'Cộng trung bình p99 của từng server để ra p99 toàn hệ thống',
        scenario: 'Hệ thống có 10 máy chủ API. Đội vận hành tính p99 trên từng máy rồi lấy trung bình cộng 10 con số đó đưa lên báo cáo tổng.',
        impact: 'Sai lệch toán học nghiêm trọng! Nếu 1 máy nhận 50% traffic và đang có p99 = 4.000ms, 9 máy còn lại rảnh có p99 = 50ms, trung bình cộng ra 445ms — che giấu hoàn toàn việc nửa số người dùng đang bị treo 4 giây.',
        mitigation: 'Không bao giờ tính trung bình của phân vị. Luôn gom dữ liệu dạng **Histogram buckets** (như `histogram_quantile` trong Prometheus) hoặc **HDR Histogram / T-Digest** rồi mới tính p99 trên tập hợp gộp.',
      },
      {
        title: 'Bufferbloat — Đường truyền đầy khiến Latency tăng gấp 20 lần',
        scenario: 'Đường truyền 100 Mbps đang bị một tiến trình backup DB đẩy kín 100% băng thông mà không có giới hạn tốc độ (QoS).',
        impact: 'Các gói tin API nhỏ bị xếp hàng phía sau hàng nghìn gói tin backup khổng lồ trong bộ đệm router (Queuing Delay), khiến ping tăng vọt từ 15ms lên 600ms dù khoảng cách địa lý không đổi.',
        mitigation: 'Giới hạn băng thông cho tiến trình nền (backup/sync), tách luồng traffic ưu tiên (QoS) và luôn giữ mức sử dụng băng thông dưới 70–80%.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đọc báo cáo hiệu năng API',
        junior: 'Nhìn vào chỉ số "Average Response Time = 48ms" và kết luận hệ thống chạy rất mượt, cho rằng khách báo lag là do mạng khách yếu.',
        senior: 'Kiểm tra biểu đồ phân vị **p50, p95, p99 và p99.9** kèm tỷ lệ lỗi, đồng thời đối chiếu phân bố theo từng nhóm endpoint và kích thước dữ liệu khách hàng.',
      },
      {
        topic: 'Tối ưu web bị chậm cho người dùng Việt Nam',
        junior: 'Nâng cấp server ở US-East từ 4 vCPU lên 16 vCPU tốn thêm hàng trăm đô mỗi tháng nhưng thời gian tải trang chỉ giảm được 15ms.',
        senior: 'Phân rã TTFB bằng `curl.exe`/DevTools để thấy 200ms là RTT xuyên Thái Bình Dương → đặt CDN Edge tại Việt Nam và chuyển Origin về Singapore/VN, giảm ngay 160–200ms.',
      },
      {
        topic: 'Ước lượng hạ tầng cho dự án mới',
        junior: 'Đoán đại "chắc cần 2 con server" hoặc lấy Average QPS chia đều 24 tiếng để chọn cấu hình, dẫn đến sập ngay giờ cao điểm đầu tiên.',
        senior: 'Viết bảng **Napkin Math** đầy đủ: DAU → Avg QPS → Peak QPS (×5–10) → Egress Mbps (×8) → Storage 3 năm (×3 replica) để ra quyết định dựa trên số liệu.',
      },
      {
        topic: 'Tối ưu độ trễ trong Microservices',
        junior: 'Chỉ tập trung tối ưu code từng hàm nhỏ lẻ bớt 2ms nhưng để Frontend gọi nối tiếp 8 API waterfall.',
        senior: 'Nhìn toàn bộ đường găng (Critical Path): gom request, gọi song song (parallel), tận dụng HTTP/2 Keep-Alive và cắt bớt fan-out không cần thiết để tiết kiệm hàng trăm mili-giây.',
      },
    ],
    myths: [
      {
        myth: 'Nâng cấp gói mạng từ 100 Mbps lên 1 Gbps sẽ giúp giảm ping (Latency) đi 10 lần.',
        truth: 'Sai hoàn toàn. Khi đường truyền chưa bị tắc nghẽn, nâng băng thông chỉ giúp tải file lớn nhanh hơn; độ trễ 1 gói tin nhỏ (ping, API JSON) vẫn bị khóa chặt bởi tốc độ ánh sáng trong cáp quang và khoảng cách địa lý.',
      },
      {
        myth: 'Average Latency dưới 100ms nghĩa là hầu hết người dùng đều có trải nghiệm dưới 100ms.',
        truth: 'Không hề! Trong phân phối lệch phải (hoặc phân phối hai đỉnh — ví dụ 50% cache hit 5ms và 50% cache miss 190ms), Average = 97.5ms nhưng tới một nửa người dùng phải chờ gần 200ms, còn p99 có thể lên tới vài giây.',
      },
      {
        myth: 'Chỉ cần tối ưu từng microservice đạt p99 = 200ms thì toàn bộ trang web cũng có p99 = 200ms.',
        truth: 'Sai vì hiệu ứng **Tail Latency Amplification**. Nếu 1 trang web gọi song song 20 microservice, xác suất dính ít nhất 1 service rơi vào p99 tăng vọt lên 18.2%, khiến p99 thực tế của trang tệ hơn rất nhiều so với p99 từng thành phần.',
      },
      {
        myth: 'Napkin Math chỉ để thi phỏng vấn Big Tech, đi làm thực tế có công cụ giám sát rồi không cần tính nhẩm.',
        truth: 'Ngược lại! Đi làm thực tế, Napkin Math giúp bạn phát hiện ngay một bản thiết kế "chết từ trong trứng nước" (ví dụ cần 40 Gbps egress cho 1 máy chủ duy nhất) chỉ trong 2 phút họp thiết kế, tiết kiệm hàng tuần code sai hướng.',
      },
    ],
    references: [
      { label: 'Jeff Dean & Luiz André Barroso — The Tail at Scale (Communications of the ACM)', url: 'https://research.google/pubs/the-tail-at-scale/' },
      { label: 'Ilya Grigorik — High Performance Browser Networking: Latency & Bandwidth', url: 'https://hpbn.co/primer-on-latency-and-bandwidth/' },
      { label: 'web.dev — Time to First Byte (TTFB) & Core Web Vitals', url: 'https://web.dev/articles/ttfb' },
      { label: 'Prometheus Documentation — Histograms and Summaries (p95/p99)', url: 'https://prometheus.io/docs/practices/histograms/' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki (Flash Sale 0h ngày 11.11)',
      tag: 'Peak QPS & Napkin Math',
      title: 'Tại sao hệ thống chịu mượt 2.000 QPS ngày thường nhưng 00:00:00 ngày 11.11 vẫn sập?',
      story:
        'Ngày thường lưu lượng mua sắm phân bổ tương đối đều trong 16 tiếng ban ngày, với Peak QPS chỉ gấp khoảng 3–4 lần Average QPS. Nhưng đúng 00:00:00 ngày siêu sale 11.11, hàng triệu người dùng cùng nhìn đồng hồ đếm ngược và bấm "Săn Voucher / Đặt hàng" trong đúng 5 giây đầu tiên — đẩy **Peak QPS vọt gấp 20–50× Average QPS**! Auto-scaling trên Cloud cần 2–5 phút mới khởi động xong máy ảo mới nên hoàn toàn vô dụng trước cú sốc 5 giây. Đội SRE bắt buộc phải làm Napkin Math trước sự kiện cả tháng, pre-warm (bật sẵn) cụm server, CDN và Redis chịu đúng đỉnh lưu lượng.',
      takeaway: 'Không bao giờ quy hoạch dung lượng theo Average QPS — luôn tính theo Peak QPS kèm hệ số đột biến thực tế của ngành hàng.',
    },
    {
      app: 'Amazon & Google Search',
      tag: 'p99 Tail Latency & Doanh thu',
      title: 'Cứ thêm 100ms độ trễ đuôi, doanh thu thương mại điện tử bốc hơi hàng trăm triệu USD',
      story:
        'Các nghiên cứu công bố nổi tiếng của Amazon chỉ ra cứ mỗi **100ms độ trễ tăng thêm** làm giảm khoảng **1% doanh số**, còn Google ghi nhận chậm thêm **500ms** khiến lưu lượng tìm kiếm giảm **20%**. Đáng chú ý nhất là phát hiện của nhóm kỹ sư tìm kiếm Google trong bài báo "The Tail at Scale": một truy vấn tìm kiếm phải quạt ra (fan-out) hàng trăm máy chủ chỉ mục cùng lúc; chỉ cần 1 máy duy nhất bị chậm ở p99.9 là cả kết quả tìm kiếm bị kẹt. Họ phải dùng kỹ thuật **Hedged Requests** (gửi bản sao dự phòng sau mốc p95) để cắt giảm tới 96% độ trễ p99.9 mà chỉ tăng thêm 2% tải hệ thống!',
      takeaway: 'Tối ưu p99/p99.9 quan trọng hơn nhiều so với cố ép p50 từ 15ms xuống 10ms, vì trải nghiệm tệ nhất mới là thứ khiến khách rời bỏ sản phẩm.',
    },
    {
      app: 'VNExpress & Zalo tại Việt Nam',
      tag: 'RTT Vật lý & Edge PoP',
      title: 'Chênh lệch 180ms giữa đặt máy chủ tại Việt Nam/Singapore so với Mỹ',
      story:
        'Khi một độc giả ở Hà Nội mở bài báo trên VNExpress với 1 tài liệu HTML và hàng chục ảnh minh họa, toàn bộ ảnh và file tĩnh được phục vụ từ cụm **CDN Edge đặt ngay trong nước (Hà Nội / TP.HCM)** với RTT chỉ **5–15ms**. Nếu đưa hạ tầng tương tự sang máy chủ đặt ở bờ Tây nước Mỹ (RTT ~200ms), riêng bước bắt tay TCP + TLS + tải HTML ban đầu đã tốn hơn 600ms trước khi trình duyệt kịp thấy dòng chữ đầu tiên — đặc biệt nặng nề hơn mỗi khi tuyến cáp quang biển AAG/APG gặp sự cố bảo trì.',
      takeaway: 'Đặt CDN Edge và cụm Origin càng gần nhóm người dùng chính càng tốt là cách tối ưu Latency hiệu quả nhất và rẻ nhất.',
    },
  ],
  lab: {
    summary: 'Tự tay đo RTT vật lý từ máy Windows của bạn tới máy chủ Việt Nam, Singapore và Mỹ; phân rã thời gian DNS/TCP/TLS/TTFB bằng `curl.exe`; và viết script Node.js nhỏ chứng minh sự dối trá của Average so với p95/p99.',
    tools: ['Windows PowerShell', 'ping', 'curl.exe', 'Node.js'],
    steps: [
      {
        title: 'Đo RTT vật lý tới máy chủ Việt Nam (VNExpress)',
        instruction: 'Mở PowerShell và chạy `ping -n 5` tới máy chủ đặt trong nước để ghi nhận độ trễ nội địa.',
        command: 'ping -n 5 vnexpress.net',
        expectedOutput: 'Pinging vnexpress.net [111.65.250.2] with 32 bytes of data:\nReply from 111.65.250.2: bytes=32 time=11ms TTL=56\n...\nMinimum = 10ms, Maximum = 14ms, Average = 11ms',
        tip: 'Trên macOS/Linux hãy đổi `-n 5` thành `-c 5`.',
      },
      {
        title: 'So sánh RTT tới Singapore/Edge (1.1.1.1) và máy chủ quốc tế (github.com)',
        instruction: 'Chạy tiếp `ping -n 5` tới `github.com` để thấy giới hạn tốc độ ánh sáng khi gói tin đi qua tuyến cáp quang biển quốc tế.',
        command: 'ping -n 5 github.com',
        expectedOutput: 'Pinging github.com [20.205.243.166] with 32 bytes of data:\nReply from 20.205.243.166: bytes=32 time=42ms TTL=115\n...\nMinimum = 40ms, Maximum = 46ms, Average = 42ms',
        tip: 'GitHub hiện có nút mạng tại Singapore (~40ms từ VN); bạn có thể thử thêm `ping -n 5 nasa.gov` hoặc một server đặt ở US-West để thấy mốc ~180–220ms.',
      },
      {
        title: 'Phân rã chi tiết DNS, TCP, TLS và TTFB bằng curl.exe',
        instruction: 'Dùng `curl.exe` với cờ `-w` (write-out) để bóc tách từng mili-giây từ lúc tra DNS, bắt tay TCP, bắt tay TLS cho đến byte dữ liệu đầu tiên (TTFB).',
        command: 'curl.exe -w "dns:%{time_namelookup}s tcp:%{time_connect}s tls:%{time_appconnect}s ttfb:%{time_starttransfer}s total:%{time_total}s`n" -o NUL -s https://vnexpress.net',
        expectedOutput: 'dns:0.014s tcp:0.028s tls:0.068s ttfb:0.105s total:0.158s',
        tip: 'Lưu ý: Trong PowerShell dùng `curl.exe` (KHÔNG gõ `curl` không đuôi vì đó là alias của Invoke-WebRequest) và `-o NUL` để bỏ nội dung HTML trên Windows.',
      },
      {
        title: 'Chứng minh Average nói dối p99 bằng 1 dòng Node.js',
        instruction: 'Chạy script mô phỏng 99 request chạy 20ms và 1 request kẹt lock DB 5.000ms để so sánh trực tiếp Average vs p50 vs p99.',
        command: 'node -e "const a=[...Array(99).fill(20),5000].sort((x,y)=>x-y);const avg=a.reduce((s,v)=>s+v,0)/a.length;const p=q=>a[Math.ceil(q*a.length)-1];console.log({avg:avg.toFixed(1)+\'ms\',p50:p(0.5)+\'ms\',p95:p(0.95)+\'ms\',p99:p(0.99)+\'ms\',p100:p(1)+\'ms\'});"',
        expectedOutput: "{ avg: '69.8ms', p50: '20ms', p95: '20ms', p99: '20ms', p100: '5000ms' }",
        tip: 'Thử đổi mảng thành 98 phần tử 20ms và 2 phần tử 5000ms để thấy p99 nhảy vọt ngay lập tức từ 20ms lên 5000ms!',
      },
    ],
    reflectionQuestions: [
      'Trong kết quả `curl.exe` ở Bước 3, vì sao `tls` (`time_appconnect`) luôn lớn hơn `tcp` (`time_connect`) ít nhất 1 vòng RTT?',
      'Nếu bạn chạy lại lệnh `curl.exe` tới cùng một trang web 2 lần liên tiếp, giá trị `dns` ở lần 2 giảm mạnh — vì sao?',
      'Một hệ thống báo điện tử có 5 triệu DAU, mỗi người đọc 8 bài/ngày (mỗi bài 1 API JSON 20 KB). Hãy tự tính nhẩm Avg QPS, Peak QPS (×5) và Băng thông API (Mbps).',
      'Khi gọi song song 15 microservice mà mỗi service có p99 = 800ms, có khoảng bao nhiêu phần trăm người dùng bị đợi từ 800ms trở lên?',
    ],
  },
  quiz: [
    {
      id: 'm9-01-q1',
      kind: 'single',
      prompt: 'Yếu tố nào đặt ra giới hạn VẬT LÝ tối thiểu không thể vượt qua cho Latency giữa Hà Nội và bờ Tây nước Mỹ?',
      options: [
        'Băng thông gói cước Internet của người dùng (100 Mbps hay 1 Gbps) và độ rộng kênh truyền dẫn quốc tế',
        'Tốc độ truyền ánh sáng trong lõi cáp quang và quãng đường địa lý khứ hồi',
        'Dung lượng bộ nhớ đệm TCP của trình duyệt và kích thước gói tin MTU mặc định',
        'Số lượng lõi CPU trên máy chủ web và tốc độ giải mã TLS 1.3 của cụm biên',
      ],
      correctIndex: 1,
      explanation: 'Ánh sáng trong lõi thủy tinh cáp quang truyền tối đa ~200.000 km/s. Với quãng đường khứ hồi ~26.000 km cộng độ trễ router, RTT tối thiểu luôn vào khoảng 150–200ms dù bạn nâng cấp băng thông hay CPU mạnh đến đâu.',
    },
    {
      id: 'm9-01-q2',
      kind: 'incident',
      context: 'Dashboard giám sát báo Average Latency của API thanh toán là 65ms (đạt chuẩn < 200ms). Tuy nhiên tổng đài CSKH vẫn nhận hàng trăm cuộc gọi phàn nàn màn hình thanh toán xoay tròn 6 giây rồi mới xong.',
      prompt: 'Chỉ số nào đã bị bỏ sót khiến đội kỹ thuật không nhìn thấy sự cố này?',
      options: [
        'Băng thông tối đa trên giao diện mạng của máy chủ thanh toán',
        'Phân vị đuôi p95 và p99 (Tail Latency)',
        'Độ trễ trung vị p50 theo từng phút trên toàn cụm API',
        'Tổng lưu lượng QPS trung bình theo khung giờ trong ngày',
      ],
      correctIndex: 1,
      explanation: 'Average (trung bình cộng) và p50 đều bị kéo thấp bởi 98% request chạy nhanh. Chỉ khi giám sát phân vị p95/p99 mới phát hiện ra nhóm 1–5% request bị kẹt 6 giây.',
    },
    {
      id: 'm9-01-q3',
      kind: 'single',
      prompt: 'Một ứng dụng phục vụ 10 triệu request/ngày. Dùng Napkin Math (`1 ngày ≈ 10⁵ giây`), Avg QPS xấp xỉ bao nhiêu?',
      options: ['≈ 10 req/s', '≈ 100 req/s', '≈ 1.000 req/s', '≈ 10.000 req/s'],
      correctIndex: 1,
      explanation: 'Tính chính xác: 10.000.000 / 86.400 ≈ 115.7 req/s. Tính nhẩm Napkin Math: 10⁷ / 10⁵ = 100 req/s — khớp hoàn toàn bậc độ lớn!',
    },
    {
      id: 'm9-01-q4',
      kind: 'incident',
      context: 'Đội hạ tầng ra mắt tính năng xem ảnh sản phẩm độ phân giải cao. Peak QPS đạt 500 req/s, mỗi response ảnh trung bình 200 KB. Server đang dùng cổng mạng 500 Mbps. Đúng giờ cao điểm, mạng nghẽn cứng và tỷ lệ timeout tăng vọt lên 40%.',
      prompt: 'Tính nhanh băng thông đầu ra (egress) thực tế cần thiết và chỉ ra lỗi nhầm lẫn của đội hạ tầng?',
      options: [
        'Cần khoảng 100 Mbps, cổng 500 Mbps vẫn còn dư rộng nên nghẽn chủ yếu do thiếu CPU nén ảnh',
        'Cần 100 MB/s = 800 Mbps, vượt xa giới hạn 500 Mbps của cổng mạng',
        'Cần khoảng 50 Mbps vì ảnh đã nén JPEG sẵn nên chỉ cần tối ưu kích thước bộ đệm TCP',
        'Cần khoảng 400 Mbps cho ảnh gốc và phần vượt ngưỡng phát sinh từ bắt tay TLS ban đầu',
      ],
      correctIndex: 1,
      explanation: '500 req/s × 200 KB = 100.000 KB/s = 100 MB/s. Quy đổi sang đơn vị mạng: 100 MB/s × 8 = 800 Mbps (chưa kể overhead TCP/TLS), vượt quá ngưỡng 500 Mbps nên gây nghẽn cổ chai và drop gói tin hàng loạt.',
    },
    {
      id: 'm9-01-q5',
      kind: 'single',
      prompt: 'Vì sao hiện tượng Tail Latency Amplification trở nên nghiêm trọng trong kiến trúc Microservices?',
      options: [
        'Vì các lời gọi nội bộ giữa Microservices không tái sử dụng kết nối TCP Keep-Alive nên phải bắt tay lại mỗi lần',
        'Vì 1 request gọi song song nhiều service; chỉ cần 1 service dính p99 chậm là cả trang bị kéo chậm theo',
        'Vì bộ cân bằng tải luôn chờ toàn bộ máy chủ đạt độ trễ p99 rồi mới tổng hợp dữ liệu JSON trả về client',
        'Vì khi tách nhỏ dịch vụ, độ trễ p50 của từng service bị cộng dồn theo cấp số nhân thành độ trễ trung bình',
      ],
      correctIndex: 1,
      explanation: 'Khi gọi song song N service độc lập, xác suất dính ít nhất 1 service chậm tăng theo công thức 1 − 0.99ᴺ. Với N = 20, tỷ lệ user bị chậm tăng vọt từ 1% lên tới 18.2%!',
    },
    {
      id: 'm9-01-q6',
      kind: 'single',
      prompt: 'Một API ở server Mỹ (RTT = 200ms từ Việt Nam) bị gọi nối tiếp 4 lần để tải xong màn hình giỏ hàng (trên kết nối đã mở sẵn). Thời gian tối thiểu chỉ tính riêng cho việc gói tin bay trên dây là bao nhiêu?',
      options: ['200ms', '400ms', '800ms', '2.000ms'],
      correctIndex: 2,
      explanation: 'Mỗi lời gọi nối tiếp phải đợi gói phản hồi của lần trước về đến máy khách mới gửi lần sau, nên 4 lần gọi nối tiếp tốn ít nhất 4 × 200ms = 800ms thời gian bay thuần túy.',
    },
  ],
  interview: [
    {
      question: 'Tại sao chúng ta không thể tính p99 của cả cụm 10 server bằng cách lấy trung bình cộng p99 của từng server?',
      answer:
        'Về mặt toán học, **trung bình của các phân vị (average of percentiles) là vô nghĩa và sai lệch nghiêm trọng**, nhất là khi lưu lượng chia không đều hoặc phân phối độ trễ khác nhau giữa các máy chủ. Ví dụ 1 server gánh 60% tải đang có p99 = 3.000ms còn 9 server kia có p99 = 40ms thì trung bình cộng ra ~336ms, che giấu hoàn toàn sự cố. Cách đúng chuẩn là lưu độ trễ ở từng server dưới dạng **Histogram buckets** (như Prometheus `le` buckets) hoặc cấu trúc **HDR Histogram / T-Digest**, cộng dồn số đếm từng bucket trên toàn cụm rồi mới nội suy ra p99 tổng.',
    },
    {
      question: 'Giải thích khái niệm "Hedged Requests" để giảm Tail Latency và cho biết khi nào TUYỆT ĐỐI KHÔNG được dùng nó?',
      answer:
        '**Hedged Requests** (Jeff Dean — Google) là kỹ thuật gửi thêm một bản sao request thứ 2 tới một replica khác nếu request đầu tiên chưa trả về sau ngưỡng p95 (ví dụ 50ms), rồi lấy kết quả nào về trước và hủy yêu cầu còn lại. Kỹ thuật này chỉ tăng ~5% tổng tải nhưng có thể giảm p99.9 xuống tới 90%. Tuy nhiên **TUYỆT ĐỐI KHÔNG dùng cho các thao tác ghi không lũy đẳng (non-idempotent)** như tạo đơn hàng hay trừ tiền — nếu không sẽ gây ghi trùng/trừ tiền 2 lần; chỉ dùng cho thao tác đọc (GET) hoặc khi đã có cơ chế idempotency nghiêm ngặt và kèm giới hạn tỷ lệ gửi dự phòng (retry budget) để tránh làm sập cụm khi hệ thống đang quá tải toàn cục.',
    },
    {
      question: 'Bạn được giao thiết kế tính năng upload và xem ảnh cho một mạng xã hội mới với 5 triệu DAU. Hãy trình bày nhanh các bước Napkin Math bạn sẽ làm trong 2 phút đầu tiên?',
      answer:
        'Tôi luôn đi theo 4 bước có cấu trúc và nêu rõ giả định với người phỏng vấn:\n1) **Lưu lượng (QPS):** Giả sử 20% user đăng 1 ảnh/ngày (= 1 triệu ảnh/ngày → Write Avg ≈ 12 req/s, Peak ×5 ≈ 60 req/s) và mỗi user xem 30 ảnh/ngày (= 150 triệu lượt xem/ngày → Read Avg ≈ 1.750 req/s, Peak ×5 ≈ 8.750 req/s).\n2) **Lưu trữ (Storage):** Mỗi ảnh sau nén ~300 KB → 1 triệu × 300 KB = 300 GB/ngày ≈ 110 TB/năm (nhân 3 bản sao replication ≈ 330 TB/năm → bắt buộc dùng Object Storage như S3).\n3) **Băng thông (Bandwidth):** Read Peak 8.750 req/s × 300 KB ≈ 2.6 GB/s × 8 ≈ **21 Gbps** → bắt buộc phải đi qua **CDN** để giảm 95% băng thông về Origin.\n4) **Kết luận kiến trúc:** Tách luồng đọc/ghi (Read-heavy 150:1), lưu ảnh ở Object Storage + CDN Edge, metadata ở DB + Redis Cache.',
    },
  ],
  deliverable: {
    title: 'Bảng tính Napkin Math & Đề xuất Kiến trúc cho trang báo điện tử 2 triệu DAU',
    brief: 'Ước lượng trên "giấy ăn" cho một trang báo Việt Nam có **2 triệu người dùng/ngày (DAU)**:\n- Trung bình mỗi người xem **10 bài báo/ngày**.\n- Mỗi bài báo tải **1 API JSON nội dung (15 KB)** và **4 ảnh minh họa (mỗi ảnh 100 KB)**.\n- Tòa soạn đăng mới **500 bài báo/ngày** (lưu trữ ít nhất 3 năm, có replication ×3).\nHãy tính: (1) Tổng lượt xem/ngày, (2) Avg QPS & Peak QPS (×5) cho API, (3) Băng thông đầu ra giờ cao điểm (Mbps/Gbps) tách riêng cho API và cho Ảnh, (4) Dung lượng lưu trữ ảnh trong 3 năm, và (5) Đề xuất kiến trúc đặt Origin & CDN để đạt p99 < 150ms cho độc giả Việt Nam.',
    rubric: [
      '25% Tính đúng tổng pageviews/ngày (20 triệu/ngày), Avg QPS API (≈ 230 req/s) và Peak QPS (≈ 1.150 req/s)',
      '25% Tính đúng băng thông Peak và đổi chuẩn MB/s → Mbps (×8): API ≈ 138 Mbps; Ảnh ≈ 3.68 Gbps',
      '25% Tính đúng dung lượng lưu trữ ảnh 3 năm (500 bài × 400 KB × 365 × 3 × 3 replica ≈ 657 GB) và nêu rõ vai trò của Object Storage',
      '25% Đề xuất kiến trúc thực tế: đẩy toàn bộ ảnh + HTML cache ra CDN có PoP tại Việt Nam để giảm >95% băng thông Origin và kéo RTT xuống ~10ms',
    ],
    sampleSolution: '1) Tổng lượt xem/ngày:\n- 2 × 10⁶ DAU × 10 bài/người = 20 triệu pageviews/ngày.\n\n2) Lưu lượng API (QPS):\n- Avg QPS = 20.000.000 / 86.400 ≈ 231 req/s (làm tròn Napkin Math: 20×10⁶ / 10⁵ = 200 req/s).\n- Peak QPS (×5 vào giờ cao điểm sáng/trưa hoặc tin nóng) ≈ 1.150 req/s.\n\n3) Băng thông đầu ra giờ cao điểm (Egress — nhớ nhân 8 đổi Byte → bit):\n- API JSON (15 KB/bài): 1.150 × 15 KB ≈ 17.25 MB/s × 8 ≈ 138 Mbps (cộng 25% overhead ≈ 175 Mbps — 1 cụm API server nhỏ chịu rất khỏe).\n- Ảnh minh họa (4 × 100 KB = 400 KB/bài): 1.150 × 400 KB = 460 MB/s × 8 = 3.68 Gbps! (Gấp ~26 lần băng thông API — nếu kéo thẳng từ Origin sẽ làm nghẽn sập đường truyền ngay lập tức).\n\n4) Lưu trữ ảnh trong 3 năm:\n- Mỗi ngày: 500 bài × 400 KB = 200 MB/ngày.\n- 1 năm: 200 MB × 365 ≈ 73 GB/năm → 3 năm ≈ 219 GB dữ liệu gốc.\n- Nhân hệ số replication ×3 để chống mất dữ liệu: ≈ 660 GB (lưu cực rẻ trên Object Storage như S3/R2).\n\n5) Đề xuất kiến trúc đạt p99 < 150ms:\n- Đẩy toàn bộ ảnh (chuyển định dạng WebP/AVIF giảm thêm 40% dung lượng) và cache JSON bài viết (TTL 30–60s) lên CDN có PoP tại Hà Nội & TP.HCM → giảm 95% tải Origin và kéo RTT xuống ~10ms.\n- Đặt Origin API tại Việt Nam hoặc Singapore (RTT ≤ 35ms), giám sát bằng Histogram p50/p95/p99.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu sếp yêu cầu giảm độ trễ p99 của trang chủ từ 900ms xuống dưới 200ms trong 2 tuần, bạn sẽ bắt đầu điều tra từ đâu trước?',
      expectedPoints: 'Không bao giờ tối ưu mù trước khi đo! Bắt đầu bằng việc phân rã độ trễ (Latency Breakdown) qua Distributed Tracing và đo mạng thực tế (RUM / curl): tách rõ 900ms nằm ở mạng (DNS/TCP/TLS/RTT địa lý), ở tầng API/Backend (GC pause, N+1 query, DB slow query/lock, gọi song song quá nhiều service fan-out) hay ở dịch vụ bên thứ ba. Xử lý nút thắt lớn nhất trên đường găng (Critical Path) trước.',
    },
    {
      role: 'Security Lead',
      question: 'Nếu ta đặt CDN công khai để giảm Latency cho trang báo/thương mại điện tử, có rủi ro bảo mật hoặc lộ dữ liệu nào cần tránh khi cache API JSON ở Edge không?',
      expectedPoints: 'Tuyệt đối không được cache nhầm nội dung cá nhân hóa (có cookie phiên đăng nhập, thông tin giỏ hàng, số dư, email người dùng) ở tầng Shared CDN Cache (lỗi Web Cache Deception / Cache Poisoning)! Phải tách rạch ròi endpoint công khai (`Cache-Control: public, s-maxage=60`) và endpoint riêng tư (`Cache-Control: private, no-store`), đồng thời cấu hình `Vary` đúng chuẩn.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao các hợp đồng cam kết chất lượng dịch vụ (SLO/SLA) của các hãng công nghệ lớn luôn viết "p99 < 300ms" chứ không viết "100% request < 300ms"?',
      expectedPoints: 'Trong hệ thống phân tán thực tế luôn tồn tại các nhiễu bất khả kháng như mất gói mạng phải truyền lại TCP, chuyển mạch tuyến cáp quang, GC pause hoặc ổ cứng vật lý chập chờn. Cam kết 100% là bất khả thi về mặt vật lý hoặc đòi hỏi chi phí vô hạn; chọn p99 / p99.9 kèm Error Budget giúp cân bằng hợp lý giữa trải nghiệm tuyệt đại đa số người dùng và chi phí hạ tầng.',
    },
  ],
};

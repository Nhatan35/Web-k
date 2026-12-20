import type { Lesson } from '../../types';

export const m9_01_latency_math: Lesson = {
  slug: 'm9-01-latency-math',
  module: 9,
  order: 1,
  code: '9.1',
  title: 'Latency, Băng thông & Napkin Math',
  subtitle: 'Hiểu rạch ròi độ trễ (Latency) vs lưu lượng (Throughput), giới hạn tốc độ ánh sáng trong cáp quang, vì sao trung bình nói dối (p50/p95/p99) và kỹ năng ước lượng nhanh trên giấy ăn.',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Phân biệt chính xác Latency (độ trễ) và Bandwidth/Throughput (băng thông/lưu lượng)',
    'Tính được giới hạn vật lý tối thiểu của RTT theo khoảng cách cáp quang (HN ↔ SG ≈ 35ms, HN ↔ Mỹ ≈ 200ms)',
    'Giải thích vì sao chỉ số trung bình (Average) che giấu lỗi và cách đọc p50, p95, p99, Tail Latency',
    'Thực hiện Back-of-the-envelope (Napkin Math) ước lượng QPS, Peak QPS và băng thông mạng trong 2 phút',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Người dùng Hà Nội', sublabel: 'Gói tin xuất phát', x: 140, y: 230 },
    { id: 'isp', kind: 'isp', label: 'Cáp quang biển', sublabel: 'v ≈ 200.000 km/s', x: 390, y: 230 },
    { id: 'sg', kind: 'server', label: 'Server Singapore', sublabel: '~2.200 km • RTT ~35ms', x: 650, y: 120 },
    { id: 'us', kind: 'server', label: 'Server Mỹ (US-West)', sublabel: '~13.000 km • RTT ~200ms', x: 650, y: 340 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'Truy vấn p99 = 850ms', x: 860, y: 120 },
  ],
  edges: [
    { from: 'client', to: 'isp', label: 'Mạng nội địa (~5ms)' },
    { from: 'isp', to: 'sg', label: '~35ms RTT' },
    { from: 'isp', to: 'us', label: '~200ms RTT', dashed: true },
    { from: 'sg', to: 'db', label: 'SQL Query' },
  ],
  steps: [
    {
      title: 'Vấn đề: "Nâng gói mạng lên 1 Gbps rồi sao chơi game server Mỹ vẫn lag 200ms?"',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Nhiều người lầm tưởng mua gói mạng băng thông to (1 Gbps) sẽ làm ping giảm về 0. Thực tế, **Băng thông (Bandwidth)** là độ rộng làn đường, còn **Độ trễ (Latency)** là thời gian 1 gói tin chạy từ điểm A tới điểm B — bị khóa cứng bởi vật lý!',
      visibleNodes: ['client', 'isp', 'us'],
      highlight: ['isp', 'us'],
      packets: [
        { from: 'client', to: 'isp', type: 'request', label: 'Ping 64 bytes' },
        { from: 'isp', to: 'us', type: 'request', label: '13.000 km cáp quang' },
        { from: 'us', to: 'isp', type: 'response', label: 'Pong (+100ms lượt về)' },
        { from: 'isp', to: 'client', type: 'response', label: 'RTT ≈ 200ms' },
      ],
      metrics: { 'Băng thông': '1 Gbps (rất rộng)', 'RTT Hà Nội ↔ Mỹ': '≈ 200ms (không giảm được!)' },
    },
    {
      title: 'Giới hạn vật lý: Ánh sáng đi trong cáp quang chỉ đạt ~200.000 km/s',
      shortTitle: 'Cáp quang',
      phase: 'setup',
      body: 'Ánh sáng trong chân không đi 300.000 km/s, nhưng trong lõi thủy tinh cáp quang (chiết suất n ≈ 1.5) chỉ còn **≈ 200.000 km/s**. Cộng thêm cáp đi vòng vèo và độ trễ qua router, 1.000 km khứ hồi tốn ít nhất **12–15ms**. Đặt server gần người dùng (Singapore) giảm RTT từ 200ms xuống **~35ms**!',
      visibleNodes: ['client', 'isp', 'sg', 'us'],
      highlight: ['sg'],
      packets: [
        { from: 'client', to: 'isp', type: 'request', label: 'GET /api/feed' },
        { from: 'isp', to: 'sg', type: 'request', label: 'HN → SG (~17ms)' },
        { from: 'sg', to: 'isp', type: 'response', label: 'SG → HN (~18ms)' },
        { from: 'isp', to: 'client', type: 'response', label: 'Tổng RTT ≈ 35ms' },
      ],
      metrics: { 'HN ↔ SG': '≈ 35ms', 'HN ↔ Mỹ': '≈ 200ms', 'Lợi thế vị trí': 'Nhanh hơn ~5.7×' },
    },
    {
      title: 'Chi phí ẩn của "nhiều vòng khứ hồi" (Chatty API)',
      shortTitle: 'Chatty RTT',
      phase: 'problem',
      body: 'Nếu trang web cần 1 TCP handshake + 1 TLS handshake + 5 API gọi nối tiếp nhau tới server Mỹ (7 RTT × 200ms), khách phải chờ **1.400ms** chỉ cho thời gian bay trên dây, chưa tính 1 mili-giây xử lý nào trên server!',
      visibleNodes: ['client', 'isp', 'us'],
      highlight: ['client', 'us'],
      packets: [
        { from: 'client', to: 'us', type: 'syn', label: '1. TCP + TLS (2 RTT = 400ms)' },
        { from: 'client', to: 'us', type: 'request', label: '2. 5 API nối tiếp (1.000ms)' },
        { from: 'us', to: 'client', type: 'error', label: 'Tổng chờ: 1.4 giây!' },
      ],
      metrics: { 'Số vòng khứ hồi': '7 RTT nối tiếp', 'Thời gian bay thuần': '1.400ms' },
    },
    {
      title: 'Cú lừa của số Trung bình (Average) — hãy nhìn p95 & p99!',
      shortTitle: 'p50 / p99',
      phase: 'solution',
      body: 'Giả sử 99 request chạy hết 20ms, nhưng 1 request bị khóa bảng DB mất **5.000ms**. Trung bình chỉ là **69ms** (trông rất đẹp!), nhưng **p99 = 5.000ms** — cứ 100 lượt bấm thì 1 khách bị treo 5 giây (và trang có 20 API thì xác suất dính ít nhất 1 request chậm lên tới ~18%)!',
      visibleNodes: ['client', 'isp', 'sg', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'sg', to: 'db', type: 'request', label: '99 query: 15ms' },
        { from: 'sg', to: 'db', type: 'error', label: '1 query (p99): 5.000ms!' },
        { from: 'db', to: 'sg', type: 'response', label: 'Tail Latency bùng nổ' },
      ],
      metrics: { 'p50 (Trung vị)': '20ms', 'Average (Đánh lừa)': '69ms', 'p99 (Đuôi chậm)': '5.000ms' },
    },
    {
      title: 'Napkin Math: Ước lượng QPS & Băng thông trong 60 giây',
      shortTitle: 'Napkin Math',
      phase: 'solution',
      body: '1 ngày có **86.400 giây ≈ 10⁵ giây**. App có **1 triệu DAU**, mỗi người gọi **20 API/ngày** → 20 triệu req/ngày → **Avg QPS ≈ 200**, **Peak QPS (×3–5) ≈ 1.000 req/s**. Mỗi response 10 KB → băng thông đỉnh ≈ **10 MB/s ≈ 80 Mbps**.',
      visibleNodes: ['client', 'isp', 'sg', 'db'],
      highlight: ['sg'],
      packets: [
        { from: 'client', to: 'sg', type: 'request', label: '1.000 req/s (Peak)' },
        { from: 'sg', to: 'client', type: 'response', label: '10 MB/s = 80 Mbps' },
      ],
      metrics: { '1 ngày': '≈ 10⁵ giây', 'Peak QPS': '≈ 1.000 req/s', 'Băng thông Peak': '≈ 80 Mbps' },
    },
    {
      title: 'Tóm tắt: Làm chủ 3 trụ cột hiệu năng trước khi viết code',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Để web nhanh: (1) Đặt server/CDN gần người dùng để giảm RTT vật lý, (2) Đo hiệu năng bằng **p95/p99** thay vì Average, (3) Dùng **Napkin Math** kiểm tra QPS & băng thông trước khi chọn cấu hình server.',
      visibleNodes: ['client', 'isp', 'sg', 'db'],
      highlight: ['client', 'sg'],
      packets: [
        { from: 'client', to: 'sg', type: 'request', label: 'Gần user + ít RTT' },
        { from: 'sg', to: 'client', type: 'response', label: 'p99 < 100ms' },
      ],
      metrics: { 'Mục tiêu API tốt': 'p99 < 200ms', 'Quy đổi': '1 Byte = 8 bits' },
    },
  ],
  theory: {
    intro:
      'Trước khi tối ưu hệ thống hay thiết kế kiến trúc chịu tải cao, kỹ sư cần nắm chắc bản chất vật lý của Latency, Throughput, phân phối thống kê (Percentile) và những con số vàng để tính nhẩm nhanh (Back-of-the-envelope estimation).',
    beginnerAnalogy: {
      headline: 'Latency vs Bandwidth giống hệt "tốc độ xe" vs "số làn đường" trên cao tốc Hà Nội – Hải Phòng!',
      story:
        '- **Băng thông (Bandwidth)** là **số làn đường** của cao tốc: mở rộng từ 2 làn lên 8 làn giúp chở được nhiều xe hơn trong mỗi giờ (**Throughput**).\n- **Độ trễ (Latency)** là **thời gian 1 chiếc xe đi từ Hà Nội đến Hải Phòng**: dù cao tốc có 100 làn, chiếc xe chạy tối đa 120 km/h vẫn mất ít nhất 1 tiếng — KHÔNG THỂ đi trong 1 phút!\n- Còn **p99** thì sao? Giả sử 99 chiếc xe qua trạm thu phí mất 10 giây, nhưng 1 chiếc gặp thanh chắn bị kẹt mất 10 phút. Nếu chỉ báo cáo "trung bình 16 giây", bạn sẽ bỏ qua việc hàng trăm tài xế mỗi ngày đang nổi điên vì kẹt cứng 10 phút!',
      mapping: [
        { realLife: 'Thời gian 1 xe đi hết quãng đường', techConcept: 'Latency / RTT (ms)', meaning: 'Độ trễ khứ hồi của 1 gói tin, bị giới hạn bởi tốc độ ánh sáng trong cáp quang.' },
        { realLife: 'Số làn đường tối đa của cao tốc', techConcept: 'Bandwidth (Mbps / Gbps)', meaning: 'Dung lượng truyền tải tối đa mỗi giây của đường truyền.' },
        { realLife: 'Số xe thực tế đi qua trạm mỗi giây', techConcept: 'Throughput / QPS (req/s)', meaning: 'Lưu lượng thực tế hệ thống xử lý thành công trong một đơn vị thời gian.' },
        { realLife: '1% xe đen đủi nhất bị kẹt trạm thu phí', techConcept: 'Tail Latency (p99)', meaning: 'Ngưỡng thời gian mà 99% request nhanh hơn và 1% chậm nhất bị vượt quá.' },
      ],
    },
    sections: [
      {
        heading: 'Bảng "Những con số vàng mọi lập trình viên cần thuộc" (Latency Numbers)',
        paragraphs: [
          'Dựa trên bảng nổi tiếng của Jeff Dean & Peter Norvig (đã cập nhật cho phần cứng hiện đại), bạn có thể thấy chênh lệch bậc độ lớn giữa RAM, SSD và Mạng:',
        ],
        table: {
          headers: ['Thao tác', 'Thời gian thực tế', 'Quy đổi theo tỉ lệ con người (1 ns = 1 giây)'],
          rows: [
            ['Đọc L1 Cache CPU', '≈ 1 ns', '1 giây'],
            ['Đọc RAM chính', '≈ 100 ns', '1.5 phút'],
            ['Đọc 4 KB từ NVMe SSD', '≈ 100 µs (0.1 ms)', '1 ngày'],
            ['Gửi gói tin trong cùng Data Center', '≈ 0.5 ms', '6 ngày'],
            ['RTT Hà Nội ↔ TP.HCM', '≈ 25 – 35 ms', '1 năm'],
            ['RTT Hà Nội ↔ Singapore', '≈ 35 – 45 ms', '1.2 năm'],
            ['RTT Hà Nội ↔ Mỹ (US-West)', '≈ 180 – 220 ms', '6 năm!'],
          ],
        },
      },
      {
        heading: 'Công thức Napkin Math chuẩn cho phỏng vấn & vận hành',
        paragraphs: [
          'Chỉ cần nhớ 4 mốc làm tròn đơn giản sau, bạn có thể ước tính tải của gần như mọi hệ thống web trong 1 phút mà không cần máy tính:',
        ],
        code: {
          language: 'text',
          caption: 'Bộ công thức tính nhẩm QPS, Băng thông & Dung lượng lưu trữ',
          content: `1) Thời gian:
   1 ngày  = 86.400 giây ≈ 10⁵ giây (100.000 giây)
   1 tháng = 30 ngày     ≈ 2.5 × 10⁶ giây

2) Quy đổi lưu lượng:
   1 triệu req/ngày ≈ 10⁶ / 10⁵ ≈ 12 req/s (Avg QPS)
   Peak QPS (giờ cao điểm / Flash Sale) ≈ 3× đến 10× Avg QPS

3) Băng thông (nhớ nhân 8 để đổi Byte sang bit!):
   100 req/s × 50 KB/req = 5.000 KB/s = 5 MB/s = 40 Mbps

4) Dung lượng lưu trữ 1 năm:
   100.000 đơn/ngày × 2 KB/đơn = 200 MB/ngày
   → 1 năm (365 ngày) ≈ 73 GB (chưa nhân hệ số replication ×3 = ~220 GB)`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Tail Latency Amplification (Khuếch đại độ trễ đuôi trong Microservices)',
        scenario: 'Trang chủ gọi song song 20 microservice khác nhau; mỗi service có p99 = 1 giây (99% nhanh, 1% chậm).',
        impact: 'Xác suất TẤT CẢ 20 service đều nhanh chỉ còn 0.99²⁰ ≈ 81.8%. Nghĩa là **18.2% người dùng** sẽ bị dính độ trễ 1 giây trở lên — cao gấp 18 lần mức 1% ban đầu!',
        mitigation: 'Giảm số lời gọi đồng bộ (fan-out), dùng cache ở tầng Gateway, áp dụng **Hedged Requests** (gửi thêm 1 request dự phòng nếu sau p95 chưa thấy trả lời) và đặt timeout chặt.',
      },
      {
        title: 'Nhầm lẫn giữa MB/s (MegaByte) và Mbps (Megabit)',
        scenario: 'Kỹ sư tính lưu lượng tải ảnh cần 100 MB/s, thấy server có card mạng 100 Mbps tưởng đủ nên không nâng cấp.',
        impact: '100 MB/s thực tế cần **800 Mbps** (gấp 8 lần)! Hệ thống ngay lập tức nghẽn cổ chai mạng, packet drop và timeout hàng loạt.',
        mitigation: 'Luôn ghi rõ chữ hoa **`B` = Byte** và chữ thường **`b` = bit** (`1 Byte = 8 bits`), cộng thêm dự phòng ít nhất 30% cho overhead TCP/TLS.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đọc báo cáo hiệu năng API',
        junior: 'Nhìn biểu đồ "Average Latency = 45ms" rồi kết luận hệ thống chạy mượt, bỏ qua phản ánh của khách bị đứng màn hình.',
        senior: 'Luôn giám sát theo phân vị **p50, p95, p99 và p99.9** (Histogram), vì chính những khách VIP (giỏ hàng lớn, lịch sử dài) thường là nhóm nằm ở đuôi p99!',
      },
      {
        topic: 'Tối ưu web bị chậm cho người dùng Việt Nam',
        junior: 'Tăng gấp đôi cấu hình CPU cho server đang đặt ở US-East (Mỹ) tốn thêm 500$/tháng nhưng khách vẫn thấy chậm.',
        senior: 'Kiểm tra Waterfall thấy TTFB tốn 250ms do RTT xuyên Thái Bình Dương → chuyển server/CDN edge về Việt Nam hoặc Singapore giúp giảm ngay 200ms miễn phí!',
      },
    ],
    myths: [
      {
        myth: 'Nâng cấp gói mạng từ 100 Mbps lên 1 Gbps sẽ giúp giảm độ trễ (ping) đi 10 lần.',
        truth: 'Sai hoàn toàn. Khi đường truyền chưa bị nghẽn, nâng băng thông chỉ giúp tải file lớn (phim, game) nhanh hơn; còn độ trễ 1 gói tin nhỏ (ping, API JSON 1 KB) vẫn bị quyết định bởi khoảng cách vật lý và số hop router.',
      },
    ],
    references: [
      { label: 'Jeff Dean — The Tail at Scale (Communications of the ACM)', url: 'https://research.google/pubs/the-tail-at-scale/' },
      { label: 'High Performance Browser Networking — Latency & Bandwidth', url: 'https://hpbn.co/primer-on-latency-and-bandwidth/' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki (Flash Sale 0h)',
      tag: 'Peak QPS & Napkin Math',
      title: 'Tại sao hệ thống bình thường chịu 1.000 QPS nhưng 0h ngày 11.11 lại sập?',
      story:
        'Ngày thường lưu lượng trải đều 24 giờ, nhưng đúng 00:00:00 ngày 11.11, hàng trăm nghìn người cùng bấm nút "Săn Voucher" trong đúng 3 giây đầu tiên. **Peak QPS có thể vọt gấp 20–50× Average QPS**! Nhờ Napkin Math trước chiến dịch, đội ngũ SRE tính trước được lưu lượng đỉnh để pre-warm (mở sẵn) máy chủ và CDN thay vì chờ Auto-scaling phản ứng chậm.',
      takeaway: 'Không bao giờ thiết kế dung lượng theo Average QPS — luôn thiết kế theo Peak QPS kèm biên độ an toàn.',
    },
  ],
  lab: {
    summary: 'Đo trực tiếp RTT vật lý từ máy bạn tới các máy chủ trong nước, Singapore và Mỹ, sau đó tự làm 1 bài tính nhẩm Napkin Math cho API thực tế.',
    tools: ['Terminal', 'ping / curl'],
    steps: [
      {
        title: 'Đo RTT tới máy chủ Việt Nam, Singapore và Mỹ',
        instruction: 'Mở Terminal và chạy lệnh `ping` tới 3 địa điểm để cảm nhận rõ giới hạn tốc độ ánh sáng trong cáp quang.',
        command: 'ping -n 5 vnexpress.net && ping -n 5 1.1.1.1 && ping -n 5 github.com',
        expectedOutput: 'VN: ~5–25ms | Singapore Edge (1.1.1.1): ~30–45ms | Mỹ/Tokyo: ~70–200ms',
        tip: 'Trên macOS/Linux thay `-n 5` bằng `-c 5`.',
      },
      {
        title: 'Đo chi tiết từng pha DNS, TCP, TLS và TTFB bằng curl',
        instruction: 'Dùng `curl` in ra thời gian từng bước để thấy phần lớn độ trễ đến từ bắt tay mạng hay xử lý server.',
        command: 'curl.exe -w "dns:%{time_namelookup}s tcp:%{time_connect}s tls:%{time_appconnect}s ttfb:%{time_starttransfer}s total:%{time_total}s\\n" -o /dev/null -s https://vnexpress.net',
        expectedOutput: 'dns:0.015s tcp:0.032s tls:0.075s ttfb:0.110s total:0.165s',
      },
    ],
    reflectionQuestions: [
      'Tại sao `tls` luôn lớn hơn `tcp` ít nhất 1 vòng RTT?',
      'Nếu hệ thống có 50 triệu request/ngày, Avg QPS và Peak QPS (×5) xấp xỉ bao nhiêu?',
    ],
  },
  quiz: [
    {
      id: 'm9-01-q1',
      kind: 'single',
      prompt: 'Yếu tố nào đặt ra giới hạn VẬT LÝ tối thiểu không thể vượt qua cho Latency giữa Hà Nội và bờ Tây nước Mỹ?',
      options: [
        'Băng thông gói cước Internet của hộ gia đình',
        'Tốc độ truyền ánh sáng trong lõi cáp quang (≈ 200.000 km/s) và quãng đường địa lý',
        'Tốc độ RAM của trình duyệt Chrome',
        'Số lõi CPU của máy chủ web',
      ],
      correctIndex: 1,
      explanation: 'Tín hiệu quang trong sợi thủy tinh không thể truyền nhanh hơn ~200.000 km/s, nên quãng đường khứ hồi ~26.000 km bắt buộc tốn ít nhất ~130–200ms kể cả với thiết bị xịn nhất.',
    },
    {
      id: 'm9-01-q2',
      kind: 'incident',
      context: 'Dashboard giám sát báo Average Latency của API thanh toán là 65ms (đạt chuẩn < 200ms). Tuy nhiên tổng đài CSKH vẫn nhận hàng trăm cuộc gọi phàn nàn màn hình thanh toán xoay tròn 6 giây.',
      prompt: 'Chỉ số nào bị bỏ sót khiến đội kỹ thuật không thấy sự cố này?',
      options: [
        'Băng thông tối đa của card mạng',
        'Phân vị đuôi p95 / p99 (Tail Latency)',
        'Số lượng dòng code của API',
        'Giá trị p50 (trung vị)',
      ],
      correctIndex: 1,
      explanation: 'Average bị kéo thấp bởi 98% request nhanh. Chỉ khi đo p95/p99 mới lộ ra nhóm 1–5% request bị chậm tới 6 giây.',
    },
    {
      id: 'm9-01-q3',
      kind: 'single',
      prompt: 'Một ứng dụng phục vụ 10 triệu request/ngày. Dùng Napkin Math (`1 ngày ≈ 10⁵ giây`), Avg QPS xấp xỉ bao nhiêu?',
      options: ['≈ 10 req/s', '≈ 100 req/s', '≈ 1.000 req/s', '≈ 10.000 req/s'],
      correctIndex: 1,
      explanation: '10.000.000 / 86.400 ≈ 115 req/s (làm tròn Napkin Math: 10⁷ / 10⁵ = 100 req/s).',
    },
    {
      id: 'm9-01-q4',
      kind: 'single',
      prompt: 'Một API trả về 20 KB dữ liệu mỗi lần gọi và đang chịu tải đỉnh 500 req/s. Băng thông đầu ra (egress) tối thiểu tính theo Mbps là bao nhiêu?',
      options: ['10 Mbps', '40 Mbps', '80 Mbps', '800 Mbps'],
      correctIndex: 2,
      explanation: '500 req/s × 20 KB = 10.000 KB/s = 10 MB/s. Đổi sang Megabit: 10 MB/s × 8 = 80 Mbps.',
    },
    {
      id: 'm9-01-q5',
      kind: 'single',
      prompt: 'Vì sao hiện tượng Tail Latency Amplification trở nên nghiêm trọng trong kiến trúc Microservices?',
      options: [
        'Vì microservices không dùng được TCP',
        'Vì 1 request từ user phải đợi nhiều service con song song; chỉ cần 1 service bị rơi vào p99 chậm thì toàn bộ trang web bị chậm theo',
        'Vì JSON không hỗ trợ số thập phân',
        'Vì p99 luôn nhỏ hơn p50',
      ],
      correctIndex: 1,
      explanation: 'Khi gọi song song N service, xác suất dính ít nhất 1 service chậm tăng theo công thức 1 − 0.99ᴺ (với N=20 là ~18.2%).',
    },
  ],
  interview: [
    {
      question: 'Tại sao chúng ta không thể tính p99 của cả cụm 10 server bằng cách lấy trung bình cộng p99 của từng server?',
      answer:
        'Về mặt toán học, trung bình của các phân vị (average of percentiles) là **vô nghĩa và sai lệch nghiêm trọng**, nhất là khi lưu lượng chia không đều giữa các server. Để gộp p99 toàn cụm chính xác, phải lưu dữ liệu dạng **Histogram / T-Digest / HDR Histogram** rồi cộng dồn các bucket trước khi tính phân vị.',
    },
  ],
  deliverable: {
    title: 'Bảng tính Napkin Math cho ứng dụng đọc báo điện tử 2 triệu DAU',
    brief: `Ước lượng trên "giấy ăn" cho một trang báo Việt Nam có **2 triệu người dùng/ngày (DAU)**:
- Trung bình mỗi người xem **10 bài báo/ngày**.
- Mỗi bài báo tải **1 API JSON (15 KB)** và **4 ảnh (mỗi ảnh 100 KB)**.
Tính: (1) Tổng lượt xem/ngày, (2) Avg QPS & Peak QPS (×5) cho API, (3) Băng thông đầu ra giờ cao điểm (Mbps) cho API và cho Ảnh, (4) Đề xuất đặt ảnh ở đâu để không đánh sập server gốc.`,
    rubric: [
      '30% Tính đúng tổng request/ngày (20 triệu pageviews/ngày) và Avg QPS API (≈ 230 req/s)',
      '30% Tính đúng Peak QPS (≈ 1.150 req/s) và đổi đúng từ MB/s sang Mbps (×8)',
      '40% Chỉ ra băng thông ảnh gấp ~26× API (≈ 3.7 Gbps ở giờ cao điểm) nên bắt buộc phải đưa qua CDN',
    ],
    sampleSolution: `- **1) Tổng lượt xem:** 2×10⁶ × 10 = **20 triệu pageviews/ngày**.\n- **2) API QPS:** Avg ≈ 20×10⁶ / 86.400 ≈ **230 req/s**. Peak (×5) ≈ **1.150 req/s**.\n- **3) Băng thông Peak:**\n  - API: 1.150 × 15 KB ≈ 17.25 MB/s × 8 ≈ **138 Mbps** (1 server tốt vẫn chịu nổi).\n  - Ảnh (400 KB/bài): 1.150 × 400 KB ≈ 460 MB/s × 8 ≈ **3.68 Gbps**!\n- **4) Kiến trúc:** Đẩy toàn bộ 4 ảnh/bài lên **CDN có PoP tại Việt Nam** để giảm 95% băng thông server gốc và giảm RTT xuống ~10ms.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu sếp yêu cầu giảm độ trễ p99 của trang chủ từ 900ms xuống dưới 200ms, bạn sẽ bắt đầu điều tra từ đâu trước?',
      expectedPoints: 'Bắt đầu từ việc phân rã độ trễ (breakdown): đo xem 900ms nằm ở mạng (DNS/TCP/TLS/RTT địa lý), ở Backend (GC pause, DB slow query, N+1 query, lock) hay ở gọi dịch vụ ngoài (third-party API). Không bao giờ tối ưu mù trước khi đo!',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao các hợp đồng cam kết chất lượng dịch vụ (SLO/SLA) của các hãng công nghệ lớn luôn viết "p99 < 300ms" chứ không viết "100% request < 300ms"?',
      expectedPoints: 'Trong hệ thống phân tán thực tế luôn có sự cố bất khả kháng (mất gói mạng, GC pause, ổ đĩa chập chờn). Đạt 100% là bất khả thi hoặc tốn chi phí vô hạn; p99 hay p99.9 giúp cân bằng giữa trải nghiệm đại đa số người dùng và chi phí vận hành hợp lý.',
    },
  ],
};

import type { Lesson } from '../../types';

export const m7_03_cdn: Lesson = {
  slug: 'm7-03-cdn',
  module: 7,
  order: 3,
  code: '7.3',
  title: 'CDN, Anycast & GeoDNS',
  subtitle: 'Đưa ảnh, video và trang web lại sát nhà người dùng Việt Nam bằng Edge PoP; hiểu Cache Hit/Miss, Origin Shield, Cache Purge và cách Anycast & GeoDNS dẫn đường tới máy chủ gần nhất.',
  minutes: 16,
  level: 'beginner',
  simulator: 'cache-sim',
  outcomes: [
    'Giải thích vì sao tốc độ ánh sáng trong cáp quang buộc phải dùng CDN (Edge PoP gần người dùng)',
    'Đọc hiểu trạng thái `cf-cache-status` (`HIT`, `MISS`, `EXPIRED`, `BYPASS`) trong HTTP Response Header',
    'Hiểu vai trò của Origin Shield và chiến lược Cache Invalidation / Cache Busting',
    'Phân biệt hai kỹ thuật định tuyến về nút gần nhất: GeoDNS và BGP Anycast',
  ],
  nodes: [
    { id: 'user_vn', kind: 'phone', label: 'Người dùng Hà Nội', sublabel: 'Mạng VNPT/Viettel', x: 115, y: 230 },
    { id: 'dns', kind: 'dns', label: 'GeoDNS / Anycast', sublabel: 'Chọn nút gần nhất', x: 310, y: 95 },
    { id: 'edge_vn', kind: 'cdn', label: 'CDN Edge PoP (HN/SG)', sublabel: 'RTT ~8 ms · Cache SSD', x: 460, y: 230 },
    { id: 'shield', kind: 'cache', label: 'Origin Shield (SG)', sublabel: 'Gom Cache Miss', x: 675, y: 145 },
    { id: 'origin', kind: 'server', label: 'Origin Server (Mỹ)', sublabel: 'RTT ~220 ms', x: 870, y: 230 },
  ],
  edges: [
    { from: 'user_vn', to: 'dns', label: 'Tìm máy chủ gần', dashed: true },
    { from: 'user_vn', to: 'edge_vn', label: '~8 ms (Siêu nhanh!)' },
    { from: 'edge_vn', to: 'shield', label: 'Khi Cache MISS' },
    { from: 'shield', to: 'origin', label: 'Chỉ 1 lần gọi về Mỹ' },
    { from: 'user_vn', to: 'origin', label: 'Không CDN: ~220 ms vòng quanh Trái Đất', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Đứt cáp quang biển & giới hạn vật lý của tốc độ ánh sáng!',
      shortTitle: 'Chậm vì xa',
      phase: 'problem',
      body: 'Máy chủ gốc (**Origin Server**) đặt tại Mỹ cách Hà Nội ~14.000 km. Dù mạng nhà bạn mạnh 1 Gbps, ánh sáng đi-về trong sợi cáp quang cũng mất ít nhất **~200–250 ms mỗi RTT**! Bắt tay TCP + TLS + tải 50 tấm ảnh có thể mất 5–8 giây.',
      visibleNodes: ['user_vn', 'origin'],
      highlight: ['origin'],
      packets: [
        { from: 'user_vn', to: 'origin', type: 'request', label: 'GET /banner.jpg (14.000 km)' },
        { from: 'origin', to: 'user_vn', type: 'response', label: 'Chờ mỏi mòn ~240 ms/RTT' },
      ],
      metrics: { 'Khoảng cách': '~14.000 km (VN ↔ Mỹ)', 'Độ trễ 1 RTT': '~220 ms' },
    },
    {
      title: 'GeoDNS & BGP Anycast: Tự động lái bạn tới trạm Edge gần nhà nhất!',
      shortTitle: 'Anycast/Geo',
      phase: 'setup',
      body: 'CDN đặt hàng trăm trạm máy chủ biên (**Edge PoP**) khắp thế giới (bao gồm ngay tại Hà Nội & TP.HCM). Nhờ **GeoDNS** hoặc **BGP Anycast** (mọi trạm dùng chung 1 IP duy nhất, router Internet tự đẩy tới trạm ít hop nhất), gói tin của bạn được dẫn thẳng tới trạm Việt Nam.',
      visibleNodes: ['user_vn', 'dns', 'edge_vn'],
      highlight: ['dns', 'edge_vn'],
      packets: [
        { from: 'user_vn', to: 'dns', type: 'dns', label: 'Trạm nào gần Hà Nội nhất?' },
        { from: 'dns', to: 'user_vn', type: 'response', label: 'Đi tới Edge PoP Hà Nội!' },
      ],
      metrics: { 'Edge PoP': 'Ngay tại HN / TP.HCM', 'RTT tới Edge': 'Chỉ ~8 ms (nhanh gấp 25×)' },
    },
    {
      title: 'Khách đầu tiên: Cache MISS → Edge về Origin lấy và lưu bản sao',
      shortTitle: 'Cache MISS',
      phase: 'solution',
      body: 'Lần đầu tiên có người tải `/banner.jpg`, trạm Edge Hà Nội chưa có sẵn ảnh → **`cf-cache-status: MISS`**. Trạm Edge đi lấy từ Origin về, trả cho khách, đồng thời **lưu bản sao lên ổ SSD của Edge** trong thời gian `Cache-Control: max-age=86400`.',
      visibleNodes: ['user_vn', 'edge_vn', 'origin'],
      highlight: ['edge_vn', 'origin'],
      packets: [
        { from: 'user_vn', to: 'edge_vn', type: 'request', label: 'GET /banner.jpg' },
        { from: 'edge_vn', to: 'origin', type: 'request', label: 'MISS → Kéo từ Origin' },
        { from: 'origin', to: 'edge_vn', type: 'response', label: '200 OK + Cache-Control' },
        { from: 'edge_vn', to: 'user_vn', type: 'response', label: 'Trả ảnh (MISS)' },
      ],
      metrics: { 'cf-cache-status': 'MISS', 'Hành động Edge': 'Lưu bản sao 24 giờ' },
    },
    {
      title: '99.999 khách tiếp theo: Cache HIT siêu tốc ngay tại Hà Nội!',
      shortTitle: 'Cache HIT',
      phase: 'solution',
      body: 'Từ người dùng thứ 2 đến người thứ 100.000, trạm Edge Hà Nội rút ngay ảnh từ bộ nhớ đệm trả về trong **~8 ms** (**`cf-cache-status: HIT`**)! Origin Server ở Mỹ hoàn toàn rảnh rỗi, tiết kiệm tới 95% băng thông và chi phí server.',
      visibleNodes: ['user_vn', 'edge_vn', 'origin'],
      highlight: ['edge_vn'],
      packets: [
        { from: 'user_vn', to: 'edge_vn', type: 'request', label: 'GET /banner.jpg' },
        { from: 'edge_vn', to: 'user_vn', type: 'response', label: '200 OK · HIT (8 ms!)' },
      ],
      metrics: { 'cf-cache-status': 'HIT', 'Tải lên Origin': '0% (được bảo vệ hoàn toàn)' },
    },
    {
      title: 'Origin Shield: Tấm đệm thứ 2 chống 300 trạm Edge cùng ùa về Origin',
      shortTitle: 'Origin Shield',
      phase: 'solution',
      body: 'Khi vừa đăng bài báo mới hay vừa xóa cache, nếu 300 trạm Edge toàn cầu cùng bị `MISS` và gọi thẳng về Origin cùng 1 giây thì Origin sẽ sập! **Origin Shield** (Tiered Cache) đứng giữa gom 300 request đó lại thành **1 lần duy nhất** gọi vào Origin.',
      visibleNodes: ['user_vn', 'edge_vn', 'shield', 'origin'],
      highlight: ['shield'],
      packets: [
        { from: 'edge_vn', to: 'shield', type: 'request', label: '300 Edge MISS → vào Shield' },
        { from: 'shield', to: 'origin', type: 'request', label: 'Gom thành 1 request duy nhất' },
        { from: 'origin', to: 'shield', type: 'response', label: 'Lưu ở Shield, phát về các Edge' },
      ],
      metrics: { 'Request về Origin': 'Giảm từ 300 xuống 1', 'Cache Hit Ratio': 'Tăng vượt 98%' },
    },
    {
      title: 'Cập nhật nội dung mới: Cache Purge & File Hashing (Cache Busting)',
      shortTitle: 'Xóa Cache',
      phase: 'recap',
      body: 'Nếu bạn sửa file `style.css` trên Origin nhưng Edge vẫn giữ bản cũ 30 ngày, khách sẽ thấy giao diện vỡ! Hai cách chuẩn: gọi API **Cache Purge** xóa bản cũ trên CDN, hoặc tốt hơn nữa là đổi tên file kèm mã băm **`app.9f2a1c.js`** (Cache Busting) để cache vĩnh viễn (`immutable`) mà không lo cũ!',
      visibleNodes: ['user_vn', 'edge_vn', 'origin'],
      highlight: ['edge_vn', 'origin'],
      packets: [
        { from: 'origin', to: 'edge_vn', type: 'event', label: 'PURGE /news hoặc đổi tên app.9f2a.js' },
        { from: 'edge_vn', to: 'user_vn', type: 'response', label: 'Bản mới nhất, vẫn HIT!' },
      ],
      metrics: { 'Tệp tĩnh JS/CSS': 'Hash tên + max-age=1 năm', 'Trang tin/API': 'TTL ngắn + Purge API' },
    },
  ],
  theory: {
    intro:
      '**CDN (Content Delivery Network)** là mạng lưới hàng trăm cụm máy chủ phân tán toàn cầu giúp rút ngắn khoảng cách vật lý giữa nội dung và người dùng. Không chỉ tăng tốc web, CDN còn là tuyến phòng thủ đầu tiên hấp thụ các cuộc tấn công DDoS hàng trăm Gbps.',
    beginnerAnalogy: {
      headline: 'CDN giống hệt hệ thống "cửa hàng tiện lợi WinMart / Circle K" ở ngay đầu ngõ nhà bạn!',
      story:
        '- Nhà máy sản xuất sữa Vinamilk (**Origin Server**) nằm ở tận Bình Dương. Nếu mỗi sáng muốn uống 1 hộp sữa bạn phải tự chạy xe từ Hà Nội vào tận nhà máy Bình Dương mua thì mất cả ngày trời (độ trễ cao) và nhà máy cũng tắc nghẽn xe cộ!\n- Thay vào đó, họ đặt hàng nghìn cửa hàng tiện lợi ngay đầu ngõ ở Hà Nội, Đà Nẵng, Cần Thơ (**CDN Edge PoP**).\n- Người đầu tiên hỏi mua vị sữa mới mà cửa hàng chưa có (**Cache MISS**): cửa hàng gọi kho tổng (**Origin Shield**) lấy về bán và xếp đầy kệ. 500 người hàng xóm tới sau chỉ việc đi bộ 2 phút ra đầu ngõ lấy ngay (**Cache HIT**).\n- **GeoDNS / Anycast** chính là Google Maps tự chỉ bạn ra cửa hàng cách nhà 200 m thay vì chỉ vào tận Sài Gòn!',
      mapping: [
        { realLife: 'Nhà máy sản xuất gốc đặt xa hàng nghìn km', techConcept: 'Origin Server', meaning: 'Máy chủ gốc của bạn nơi lưu dữ liệu thật và chạy logic backend.' },
        { realLife: 'Cửa hàng tiện lợi ngay đầu ngõ mỗi tỉnh thành', techConcept: 'CDN Edge PoP (Point of Presence)', meaning: 'Máy chủ đệm đặt gần người dùng để phục vụ ảnh, video, JS/CSS trong vài ms.' },
        { realLife: 'Kho trung chuyển miền Bắc gom đơn thay cho nhà máy', techConcept: 'Origin Shield (Tiered Cache)', meaning: 'Lớp cache trung gian ngăn hàng trăm Edge PoP cùng lúc gọi về làm sập Origin.' },
        { realLife: 'Bản đồ tự dẫn bạn tới cửa hàng gần nhất đang mở cửa', techConcept: 'GeoDNS & BGP Anycast', meaning: 'Kỹ thuật định tuyến mạng giúp người dùng luôn nối vào Edge PoP gần & khỏe nhất.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh GeoDNS và BGP Anycast — Hai cách tìm trạm CDN gần nhất',
        paragraphs: [
          'Làm sao một tên miền duy nhất như `cdn.shop.vn` lại dẫn người ở Hà Nội tới máy chủ Hà Nội, còn người ở Tokyo tới máy chủ Tokyo? Internet dùng hai kỹ thuật nền tảng sau:',
        ],
        table: {
          headers: ['Tiêu chí', 'GeoDNS (Định tuyến ở tầng DNS)', 'BGP Anycast (Định tuyến ở tầng IP/Router)'],
          rows: [
            ['Cách hoạt động', 'DNS server tra vị trí địa lý của Resolver để trả về **IP khác nhau** cho từng vùng', 'Tất cả 300 trạm Edge dùng **CHUNG 1 địa chỉ IP duy nhất**; giao thức BGP trên router Internet tự đẩy gói tin tới trạm gần nhất'],
            ['Tốc độ chuyển đổi khi 1 trạm sập (Failover)', 'Chậm hơn (phụ thuộc DNS TTL, có thể mất 30s – vài phút)', 'Gần như tức thì (vài giây) khi router rút tuyến BGP của trạm hỏng'],
            ['Khả năng chịu DDoS', 'Dễ bị tập trung tấn công vào IP của 1 trạm đơn lẻ', 'Cực mạnh: lưu lượng DDoS toàn cầu tự bị phân tán và hấp thụ đều bởi hàng trăm trạm'],
            ['Độ chính xác vị trí', 'Dễ lệch nếu user Việt Nam đặt DNS là `8.8.8.8` nhưng thiếu EDNS Client Subnet', 'Đi theo đường định tuyến mạng thực tế (nhưng đôi khi BGP ưu tiên chi phí hợp đồng ISP hơn khoảng cách km)'],
            ['Ứng dụng thực tế', 'AWS Route 53 Geolocation, hệ thống Video Streaming lớn', 'Cloudflare (`1.1.1.1`), Google DNS (`8.8.8.8`), Fastly, CloudFront'],
          ],
        },
      },
      {
        heading: 'Đọc vị các HTTP Header quan trọng khi làm việc với CDN',
        paragraphs: [
          'Kỹ sư hệ thống điều khiển CDN hoàn toàn bằng các HTTP Cache Header chuẩn RFC 9111. Dưới đây là 2 cấu hình tiêu biểu cho file tĩnh có mã băm và trang nội dung động:',
        ],
        code: {
          language: 'http',
          caption: 'Phân biệt Cache-Control cho JS/CSS đã hash tên vs HTML/API',
          content: `# 1. Ảnh, JS, CSS có mã băm trong tên (VD: main.8f3c2a.js) → Cache 1 năm bất biến!
HTTP/2 200 OK
Cache-Control: public, max-age=31536000, immutable
cf-cache-status: HIT

# 2. Trang HTML tin tức / danh mục sản phẩm → Trình duyệt không cache cứng, CDN cache 60s
HTTP/2 200 OK
Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300
cf-cache-status: HIT
Age: 42`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa rò rỉ dữ liệu cá nhân do Cache nhầm trang đã đăng nhập (Web Cache Deception)',
        scenario: 'Cấu hình CDN cache theo đuôi `.css`/`.jpg` hoặc cache toàn bộ trang `/profile` mà quên kiểm tra `Cache-Control: private, no-store` hoặc bỏ qua Cookie phiên.',
        impact: 'Anh A vào xem số dư tài khoản → CDN lưu trang HTML có số dư của anh A lại → Chị B vào sau nhận được Cache HIT chứa toàn bộ thông tin riêng tư của anh A!',
        mitigation: 'Mọi response chứa dữ liệu riêng tư BẮT BUỘC trả `Cache-Control: private, no-store`. Không bao giờ cấu hình CDN cache mọi URL bừa bãi khi có header `Cookie` hoặc `Authorization`.',
      },
      {
        title: 'Cache Key bị phân mảnh vì tham số theo dõi quảng cáo (`?fbclid=...`, `?utm_source=...`)',
        scenario: 'Người dùng bấm link từ Facebook vào `shop.vn/ao-thun?fbclid=IwAR3x9...`. Mỗi người có một mã `fbclid` hoàn toàn khác nhau!',
        impact: 'Nếu CDN lấy nguyên toàn bộ URL (bao gồm query string) làm Cache Key, 100.000 người bấm link tạo ra 100.000 lần `Cache MISS`, làm tỷ lệ HIT tụt về 0% và đánh sập Origin!',
        mitigation: 'Cấu hình **Cache Key Normalization** trên CDN để bỏ qua các tham số marketing (`utm_*`, `fbclid`, `gclid`) khi tính khóa cache.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách cập nhật giao diện JS/CSS mới mà không dính cache cũ',
        junior: 'Giữ nguyên tên file `bundle.js`, mỗi lần deploy xong lại bấm "Purge Everything" trên Cloudflare (xóa sạch cả hàng chục GB ảnh đang HIT rất tốt) rồi vẫn bị khách kêu phải bấm `Ctrl + F5`.',
        senior: 'Dùng **Content Hashing** (`bundle.7a91e2.js`) kèm `Cache-Control: public, max-age=31536000, immutable`, chỉ giữ `index.html` có `max-age=0, must-revalidate`. Deploy bản mới có hiệu lực 100% ngay lập tức mà không cần Purge!',
      },
      {
        topic: 'Phân biệt `max-age` và `s-maxage` trong Cache-Control',
        junior: 'Đặt `max-age=3600` cho trang bài báo → sửa lỗi chính tả trên server và Purge CDN rồi mà trình duyệt khách vẫn giữ bản sai suốt 1 tiếng!',
        senior: 'Đặt `max-age=0, s-maxage=3600`: chỉ cho phép **Shared Cache (CDN)** lưu 1 giờ (vì ta chủ động Purge được trên CDN), còn trình duyệt luôn hỏi lại CDN để nhận bản mới nhất.',
      },
    ],
    myths: [
      {
        myth: 'CDN chỉ cache được ảnh, video, JS/CSS — còn API hay trang web động thì chịu chết.',
        truth:
          'CDN hiện đại hoàn toàn cache được **API đọc nhiều ít đổi** (như danh sách sản phẩm, tỷ giá, tin tức) với TTL ngắn 10–60 giây kèm `stale-while-revalidate`, thậm chí chạy cả code ở biên (Cloudflare Workers / Edge Functions).',
      },
      {
        myth: 'Dùng CDN sẽ làm mất khả năng chống DDoS vì lộ IP Origin.',
        truth:
          'Ngược lại, CDN chính là lá chắn DDoS mạnh nhất — miễn là bạn cấu hình **Firewall trên Origin chỉ cho phép dải IP của CDN truy cập cổng 80/443**, tránh để kẻ tấn công dò ra IP thật và đánh trực tiếp (bypass CDN).',
      },
    ],
    references: [
      { label: 'MDN — HTTP Caching & Cache-Control', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching' },
      { label: 'Cloudflare Docs — Default Cache Behavior & cf-cache-status', url: 'https://developers.cloudflare.com/cache/concepts/cache-responses/' },
      { label: 'RFC 9111 — HTTP Caching', url: 'https://datatracker.ietf.org/doc/html/rfc9111' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Zing News / YouTube tại Việt Nam',
      tag: 'Giảm tải & chống đứt cáp',
      title: 'Xem video 4K YouTube mượt mà dù cáp quang biển AAG đang đứt',
      story:
        'Google đặt hàng loạt cụm máy chủ **Google Global Cache (GGC)** ngay bên trong mạng lưới của Viettel, VNPT, FPT tại Việt Nam. Các video hot được kéo 1 lần duy nhất từ nước ngoài về rồi lưu thẳng tại trạm GGC nội địa — nhờ đó dù tuyến cáp quang đi Mỹ/Singapore gặp sự cố, bạn vẫn xem video YouTube 4K mượt mà vì dữ liệu chỉ chạy vòng trong nước!',
      takeaway: 'Đưa dữ liệu tới sát người dùng giúp đánh bại cả độ trễ địa lý lẫn sự cố cáp quốc tế.',
    },
  ],
  lab: {
    summary: 'Kiểm tra trực tiếp header `cf-cache-status`, `age` và mã sân bay của trạm Edge PoP phục vụ bạn bằng `curl`, sau đó thử mô phỏng tỉ lệ Cache Hit trong **Cache Simulator** ở Tab ④.',
    tools: ['Terminal', 'curl', 'Cache Simulator'],
    steps: [
      {
        title: 'Kiểm tra trạm CDN Edge nào đang phục vụ bạn (mã sân bay HAN / SGN / SIN)',
        instruction: 'Gọi thử tới endpoint chẩn đoán của Cloudflare để xem bạn đang nối vào trạm Edge ở Hà Nội (`HAN`), TP.HCM (`SGN`) hay Singapore (`SIN`).',
        command: 'curl.exe -s https://www.cloudflare.com/cdn-cgi/trace',
        expectedOutput: 'colo=HAN (hoặc SGN/SIN)\nhttp=http/2\ntls=TLSv1.3',
        tip: 'Trường `colo=` là mã sân bay IATA của Data Center gần nhất đang tiếp đón bạn nhờ BGP Anycast!',
      },
      {
        title: 'Quan sát Cache HIT và thuộc tính Age trên một file tĩnh CDN',
        instruction: 'Kiểm tra header trả về của thư viện JS công cộng trên Cloudflare CDN.',
        command: 'curl.exe -I https://cdnjs.cloudflare.com/ajax/libs/lodash.js/4.17.21/lodash.min.js',
        expectedOutput: 'cf-cache-status: HIT\ncache-control: public, max-age=30672000\nage: ...',
      },
    ],
    reflectionQuestions: [
      'Tại sao header `Age: 120` xuất hiện trong phản hồi từ CDN? Con số đó nói lên điều gì?',
      'Nếu website bạn có IP Origin bị lộ trong lịch sử DNS cũ, kẻ tấn công có thể làm gì để vô hiệu hóa hoàn toàn lớp bảo vệ của CDN?',
    ],
  },
  quiz: [
    {
      id: 'm7-03-q1',
      kind: 'single',
      prompt: 'Khi kiểm tra Response Header từ Cloudflare thấy `cf-cache-status: HIT`, điều đó có nghĩa là gì?',
      options: [
        'Yêu cầu bị tường lửa chặn vì nghi tấn công',
        'Trạm Edge CDN đã có sẵn bản sao hợp lệ và trả thẳng về cho người dùng mà không cần gọi về Origin Server',
        'Origin Server vừa bị quá tải',
        'Tệp tin vượt quá dung lượng cho phép cache',
      ],
      correctIndex: 1,
      explanation: '`HIT` nghĩa là tìm thấy dữ liệu trong bộ nhớ đệm tại Edge PoP gần người dùng, không phát sinh tải lên máy chủ gốc.',
    },
    {
      id: 'm7-03-q2',
      kind: 'single',
      prompt: 'Vai trò chính của **Origin Shield** (Tiered Cache) trong kiến trúc CDN là gì?',
      options: [
        'Mã hóa mật khẩu người dùng trước khi lưu vào Database',
        'Đóng vai trò lớp đệm gom các Cache MISS từ hàng trăm trạm Edge lại thành số ít request gọi về Origin Server',
        'Thay thế hoàn toàn DNS',
        'Nén video từ 4K xuống 480p',
      ],
      correctIndex: 1,
      explanation: 'Không có Origin Shield, 300 trạm Edge cùng bị MISS sẽ đồng loạt đánh vào Origin; Origin Shield gom chúng lại thành 1 lần gọi về gốc.',
    },
    {
      id: 'm7-03-q3',
      kind: 'incident',
      context: 'Một chiến dịch quảng cáo Facebook đổ 50.000 lượt truy cập/phút vào trang sản phẩm `shop.vn/deal?fbclid=<mã_ngẫu_nhiên>`. Dù đã bật Cloudflare CDN, tỉ lệ Cache Hit vẫn tụt xuống 1% và Origin Server bị sập!',
      prompt: 'Nguyên nhân nào khiến CDN bị vô hiệu hóa trong chiến dịch này?',
      options: [
        'Do Facebook chặn Cloudflare',
        'Do mỗi khách có một tham số `?fbclid=...` khác nhau làm biến đổi Cache Key, khiến mọi lượt truy cập đều bị Cache MISS',
        'Do hết dung lượng ổ đĩa trình duyệt',
        'Do chưa bật HTTP/3',
      ],
      correctIndex: 1,
      explanation: 'CDN mặc định tính cả query string vào Cache Key. Cần cấu hình bỏ qua các tham số tracking (`fbclid`, `utm_*`) để 50.000 người dùng chung 1 bản cache.',
    },
    {
      id: 'm7-03-q4',
      kind: 'single',
      prompt: 'Điểm đặc biệt của **BGP Anycast** so với **GeoDNS** là gì?',
      options: [
        'BGP Anycast chỉ hoạt động trên mạng Wi-Fi nội bộ',
        'Nhiều trạm Edge trên toàn cầu cùng quảng bá CHUNG 1 địa chỉ IP duy nhất, và hạ tầng router Internet tự động dẫn gói tin tới trạm gần nhất',
        'BGP Anycast không cần dùng IP',
        'GeoDNS luôn failover nhanh hơn BGP Anycast',
      ],
      correctIndex: 1,
      explanation: 'Anycast chia sẻ 1 IP trên toàn cầu (như `1.1.1.1`) và nhờ BGP chọn tuyến ngắn nhất, đồng thời tự động chuyển hướng nhanh khi 1 trạm gặp sự cố.',
    },
    {
      id: 'm7-03-q5',
      kind: 'single',
      prompt: 'Header nào sau đây là chuẩn mực an toàn nhất cho API `/api/me` trả về số dư tài khoản cá nhân của người dùng?',
      options: [
        'Cache-Control: public, max-age=3600',
        'Cache-Control: public, s-maxage=60',
        'Cache-Control: private, no-store',
        'Cache-Control: immutable',
      ],
      correctIndex: 2,
      explanation: '`private, no-store` cấm tuyệt đối CDN cũng như bộ nhớ đệm chia sẻ lưu lại thông tin nhạy cảm của từng cá nhân.',
    },
  ],
  interview: [
    {
      question: 'Giải thích cơ chế `stale-while-revalidate` trong `Cache-Control` và vì sao nó cực kỳ hữu ích khi kết hợp với CDN?',
      answer:
        'Ví dụ `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`: trong 60s đầu CDN trả bản tươi ngay lập tức. Từ giây 61 đến giây 360, khi có khách tới, CDN vẫn trả ngay bản hơi cũ (stale) trong ~8 ms để khách không phải chờ, đồng thời **âm thầm gọi về Origin ở chế độ nền** để làm mới cache cho khách tiếp theo!',
    },
    {
      question: 'Làm sao ngăn kẻ tấn công tìm ra IP thật của Origin Server và tấn công DDoS vòng qua (bypass) Cloudflare CDN?',
      answer:
        'Ba biện pháp đồng bộ: (1) Cấu hình Firewall / Security Group trên Origin chỉ cho phép cổng 80/443 nhận kết nối từ dải IP công khai của Cloudflare (hoặc dùng Cloudflare Tunnel không mở cổng nào); (2) Bật Authenticated Origin Pulls (mTLS); (3) Đổi IP Origin mới nếu IP cũ từng bị lộ qua bản ghi MX email hoặc lịch sử DNS.',
    },
  ],
  deliverable: {
    title: 'Thiết kế chiến lược Cache-Control & chống lộ dữ liệu cho website thương mại điện tử dùng CDN',
    brief: `Cho 3 loại đường dẫn trên website \`shop.vn\` đứng sau CDN:
1) Tệp ảnh/JS đã gắn hash: \`/assets/main.4c8a1f.js\`
2) Trang chi tiết sản phẩm (giá cập nhật vài phút/lần): \`/products/iphone-16\`
3) API thông tin ví & đơn hàng cá nhân: \`/api/v1/wallet\`
Hãy viết chính xác header \`Cache-Control\` cho từng đường dẫn, chỉ rõ chiến lược cập nhật khi đổi nội dung và 1 quy tắc Firewall bảo vệ Origin.`,
    rubric: [
      '35% Đặt đúng `public, max-age=31536000, immutable` cho tài nguyên có hash tên',
      '35% Phân tách đúng `max-age=0, s-maxage=...` (kèm `stale-while-revalidate` hoặc Purge) cho trang sản phẩm, và `private, no-store` cho `/api/v1/wallet`',
      '30% Nêu đúng nguyên tắc khóa Firewall Origin chỉ nhận traffic từ dải IP CDN (hoặc Tunnel)',
    ],
    sampleSolution: `- **1) \`/assets/main.4c8a1f.js\`:** \`Cache-Control: public, max-age=31536000, immutable\` → Đổi code sẽ sinh tên file hash mới, không cần Purge.\n- **2) \`/products/iphone-16\`:** \`Cache-Control: public, max-age=0, s-maxage=120, stale-while-revalidate=600\` → CDN cache 2 phút, khi chủ shop đổi giá thì backend gọi API Purge đúng URL đó; trình duyệt không giữ bản cũ cứng.\n- **3) \`/api/v1/wallet\`:** \`Cache-Control: private, no-store\` → Cấm tuyệt đối CDN cache dữ liệu riêng tư.\n- **Bảo vệ Origin:** Chặn toàn bộ cổng 80/443 từ \`0.0.0.0/0\`, chỉ whitelist dải IP chính thức của nhà cung cấp CDN (hoặc dùng Cloudflare Tunnel).`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu một lập trình viên lỡ đặt mail server gửi email từ cùng IP với máy chủ Web Origin, điều gì sẽ xảy ra với lớp bảo vệ chống DDoS của CDN?',
      expectedPoints: 'Bất kỳ ai nhận được email từ hệ thống chỉ cần mở "View Original" xem header `Received:` hoặc tra bản ghi `MX`/`SPF` là biết ngay IP thật của máy chủ Web Origin → tấn công DDoS thẳng vào IP đó, vô hiệu hóa hoàn toàn CDN! Cần tách dịch vụ gửi email sang bên thứ 3 (SES/SendGrid) hoặc IP riêng.',
    },
    {
      role: 'Tech Lead',
      question: 'Tại sao dùng CDN vẫn tăng tốc được cả các API động KHÔNG THỂ CACHE (như POST thanh toán)?',
      expectedPoints: 'Nhờ 2 yếu tố: (1) **TLS Termination ngay tại Edge gần người dùng** (bắt tay TCP + TLS chỉ mất ~16 ms thay vì 2 RTT × 220 ms = 440 ms về tận Mỹ); (2) **Persistent Connection & Backbone Optimization**: Edge giữ sẵn kết nối TCP/HTTP2 mở sẵn đi trên đường cáp riêng tối ưu của CDN về Origin.',
    },
  ],
};

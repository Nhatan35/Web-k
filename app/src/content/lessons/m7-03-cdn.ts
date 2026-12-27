import type { Lesson } from '../../types';

export const m7_03_cdn: Lesson = {
  slug: 'm7-03-cdn',
  module: 7,
  order: 3,
  code: '7.3',
  title: 'CDN, Anycast & GeoDNS',
  subtitle: 'Đưa ảnh, video và trang web lại sát nhà người dùng Việt Nam bằng Edge PoP; hiểu Cache HIT/MISS, Origin Shield, Cache Purge, `stale-while-revalidate` và cách Anycast & GeoDNS dẫn đường tới trạm gần nhất.',
  minutes: 22,
  level: 'beginner',
  simulator: 'cache-sim',
  practicalGoal: {
    goal: 'Giúp bạn cấu hình CDN và các HTTP Cache Header chuẩn mực để tăng tốc website gấp 10–25 lần cho người dùng Việt Nam, cắt giảm 90% tải lên Origin Server và tránh thảm họa rò rỉ dữ liệu hay vỡ Cache Key.',
    applications: [
      {
        situation: 'Tối ưu tốc độ tải ảnh, JS/CSS và chống đứt cáp quang biển cho website đặt máy chủ ở Singapore/Mỹ',
        howYouUseIt: 'Bật Cloudflare/CloudFront CDN với **Content Hashing** (`max-age=31536000, immutable`) cho file tĩnh và `s-maxage` + `stale-while-revalidate` cho trang nội dung.',
      },
      {
        situation: 'Chạy quảng cáo Facebook/Google Ads đổ 50.000 lượt truy cập/phút vào trang sản phẩm',
        howYouUseIt: 'Cấu hình **Cache Key Normalization** loại bỏ `?fbclid=`, `?utm_*` và bật **Origin Shield** để tránh 100% request bị Cache MISS đánh sập máy chủ gốc.',
      },
      {
        situation: 'Bảo vệ máy chủ gốc trước các đợt tấn công DDoS và đảm bảo không cache nhầm dữ liệu riêng tư',
        howYouUseIt: 'Khóa Firewall Origin chỉ cho dải IP CDN (hoặc Cloudflare Tunnel) và luôn gắn `Cache-Control: private, no-store` cho mọi API có thông tin cá nhân.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'DevOps / SRE', 'Performance Engineer'],
  },
  outcomes: [
    'Giải thích giới hạn vật lý của tốc độ ánh sáng trong cáp quang biển và lý do **CDN Edge PoP** rút độ trễ từ ~220 ms xuống ~8 ms',
    'Phân biệt hai cơ chế định tuyến tới trạm gần nhất: **GeoDNS** (tầng DNS) và **BGP Anycast** (tầng IP/Router)',
    'Đọc hiểu trạng thái `cf-cache-status` (`HIT`, `MISS`, `EXPIRED`, `STALE`, `BYPASS`), điều khiển chuẩn `max-age`, `s-maxage`, `stale-while-revalidate` và dùng **Origin Shield** chống **Cache Stampede**',
    'Phòng tránh 3 sự cố thực tế với CDN: **Web Cache Deception**, phân mảnh Cache Key do `?fbclid=`, và lộ IP thật của Origin Server',
  ],
  nodes: [
    { id: 'user_vn', kind: 'phone', label: 'Người dùng Hà Nội', sublabel: 'Mạng VNPT/Viettel', x: 115, y: 235 },
    { id: 'dns', kind: 'dns', label: 'GeoDNS / Anycast', sublabel: 'Chọn trạm gần nhất', x: 305, y: 100 },
    { id: 'edge_vn', kind: 'cdn', label: 'CDN Edge PoP (HN/SG)', sublabel: 'RTT ~8 ms · Cache SSD', x: 455, y: 235 },
    { id: 'shield', kind: 'cache', label: 'Origin Shield (SG)', sublabel: 'Gom Cache MISS', x: 665, y: 130 },
    { id: 'origin', kind: 'server', label: 'Origin Server (Mỹ)', sublabel: 'RTT ~220 ms', x: 865, y: 235 },
    { id: 'attacker', kind: 'attacker', label: 'Botnet DDoS', sublabel: '300 Gbps bị Edge chặn', x: 305, y: 365 },
  ],
  edges: [
    { from: 'user_vn', to: 'dns', label: 'Tìm máy chủ gần', dashed: true },
    { from: 'user_vn', to: 'edge_vn', label: '~8 ms (Siêu nhanh!)' },
    { from: 'edge_vn', to: 'shield', label: 'Khi Cache MISS' },
    { from: 'shield', to: 'origin', label: 'Chỉ 1 lần gọi về Mỹ' },
    { from: 'user_vn', to: 'origin', label: 'Không CDN: ~220 ms vòng quanh Trái Đất', dashed: true },
    { from: 'attacker', to: 'edge_vn', label: 'Hấp thụ DDoS ở biên', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Giới hạn vật lý — Tại sao mạng 1 Gbps vẫn tải chậm khi server ở Mỹ?',
      shortTitle: 'Chậm vì xa',
      phase: 'problem',
      body: 'Máy chủ gốc (**Origin Server**) đặt tại Mỹ cách Hà Nội khoảng **14.000 km**. Ánh sáng đi trong sợi cáp quang thủy tinh chỉ đạt ~200.000 km/giây, nên riêng thời gian 1 gói tin đi-về (**1 RTT**) đã mất cứng **~200–250 ms**! Bắt tay TCP + TLS + tải 40 tấm ảnh tuần tự có thể kéo dài 4–7 giây, nhất là khi đứt cáp quang biển.',
      visibleNodes: ['user_vn', 'origin'],
      highlight: ['origin'],
      packets: [
        { from: 'user_vn', to: 'origin', type: 'request', label: 'GET /banner.jpg (14.000 km)' },
        { from: 'origin', to: 'user_vn', type: 'response', label: 'Chờ mỏi mòn ~240 ms mỗi RTT' },
      ],
      metrics: { 'Khoảng cách': '~14.000 km (VN ↔ Mỹ)', 'Độ trễ 1 RTT': '~220 ms' },
    },
    {
      title: 'Bước 2: Đặt trạm CDN Edge PoP ngay tại Hà Nội và TP.HCM',
      shortTitle: 'Edge PoP',
      phase: 'setup',
      body: 'Không thể phá vỡ định luật tốc độ ánh sáng, các kỹ sư chọn cách **mang nội dung lại sát nhà người dùng**! **CDN (Content Delivery Network)** triển khai hàng trăm trạm máy chủ biên (**Edge PoP — Point of Presence**) khắp thế giới, đặt sẵn ngay trong trung tâm dữ liệu ở Hà Nội, Đà Nẵng và TP.HCM.',
      visibleNodes: ['user_vn', 'edge_vn', 'origin'],
      highlight: ['edge_vn'],
      packets: [
        { from: 'user_vn', to: 'edge_vn', type: 'request', label: 'Chỉ cách vài chục km!' },
      ],
      metrics: { 'Vị trí Edge PoP': 'Ngay tại HN / TP.HCM', 'RTT tới Edge': 'Chỉ ~8 ms (nhanh gấp 25×)' },
    },
    {
      title: 'Bước 3: GeoDNS & BGP Anycast — Làm sao tự động tìm đúng trạm gần nhà bạn?',
      shortTitle: 'Anycast / Geo',
      phase: 'setup',
      body: 'Khi bạn gõ `cdn.shop.vn`, hai cơ chế định tuyến ra tay: **GeoDNS** (máy chủ DNS xem vị trí địa lý rồi trả IP của trạm gần nhất) hoặc hiện đại hơn là **BGP Anycast** — tất cả 300 trạm Edge toàn cầu dùng **chung 1 địa chỉ IP duy nhất**, còn các router xương sống Internet tự đẩy gói tin tới trạm có đường mạng ngắn nhất!',
      visibleNodes: ['user_vn', 'dns', 'edge_vn'],
      highlight: ['dns', 'edge_vn'],
      packets: [
        { from: 'user_vn', to: 'dns', type: 'dns', label: 'Trạm nào gần Hà Nội nhất?' },
        { from: 'dns', to: 'user_vn', type: 'response', label: 'Nối thẳng Edge PoP Hà Nội!' },
      ],
      metrics: { 'GeoDNS': 'Trả IP khác nhau theo vùng', 'BGP Anycast': 'Chung 1 IP, failover vài giây' },
      callouts: [
        {
          kind: 'key',
          text: 'Địa chỉ DNS **`1.1.1.1`** của Cloudflare hay **`8.8.8.8`** của Google chính là các IP **BGP Anycast** kinh điển — người ở Hà Nội và người ở New York cùng ping `1.1.1.1` nhưng đều chỉ tốn vài mili-giây!',
        },
      ],
    },
    {
      title: 'Bước 4: Vị khách đầu tiên — Cache MISS kéo dữ liệu 1 lần về lưu trên Edge',
      shortTitle: 'Cache MISS',
      phase: 'solution',
      body: 'Người đầu tiên ở Hà Nội tải `/banner.jpg`: trạm Edge Hà Nội kiểm tra ổ SSD chưa thấy ảnh này → trả header **`cf-cache-status: MISS`**. Trạm Edge đi kéo ảnh từ Origin về, đưa cho khách, đồng thời **lưu một bản sao tại chỗ** theo thời hạn ghi trong header `Cache-Control: public, max-age=86400`.',
      visibleNodes: ['user_vn', 'edge_vn', 'origin'],
      highlight: ['edge_vn', 'origin'],
      packets: [
        { from: 'user_vn', to: 'edge_vn', type: 'request', label: 'GET /banner.jpg' },
        { from: 'edge_vn', to: 'origin', type: 'request', label: 'MISS → Kéo từ Origin Mỹ' },
        { from: 'origin', to: 'edge_vn', type: 'response', label: '200 OK + Cache-Control' },
        { from: 'edge_vn', to: 'user_vn', type: 'response', label: 'Trả ảnh (cf-cache-status: MISS)' },
      ],
      metrics: { 'cf-cache-status': 'MISS (Lần đầu)', 'Hành động Edge': 'Lưu bản sao 24 giờ' },
    },
    {
      title: 'Bước 5: 99.999 vị khách tiếp theo — Cache HIT siêu tốc ~8 ms ngay trong nước!',
      shortTitle: 'Cache HIT',
      phase: 'solution',
      body: 'Từ người dùng thứ 2 đến người thứ 100.000, trạm Edge Hà Nội rút ngay ảnh từ RAM/SSD trả thẳng về điện thoại trong **~8 ms** với header **`cf-cache-status: HIT`**! Origin Server tại Mỹ hoàn toàn nhàn rỗi, giúp cắt giảm tới **95% băng thông quốc tế** và chi phí máy chủ.',
      visibleNodes: ['user_vn', 'edge_vn', 'origin'],
      highlight: ['edge_vn'],
      packets: [
        { from: 'user_vn', to: 'edge_vn', type: 'request', label: 'GET /banner.jpg' },
        { from: 'edge_vn', to: 'user_vn', type: 'response', label: '200 OK · HIT (chỉ 8 ms!)' },
      ],
      metrics: { 'cf-cache-status': 'HIT', 'Tải lên Origin': '0% (Ngủ yên!)' },
      callouts: [
        {
          kind: 'good',
          text: 'Dù tuyến cáp quang biển đi Mỹ bị đứt hoàn toàn, người dùng Việt Nam vẫn tải ảnh và video mượt mà vì dữ liệu **Cache HIT** chỉ chạy vòng bên trong Việt Nam!',
        },
      ],
    },
    {
      title: 'Bước 6: Origin Shield — Tấm đệm gom 300 trạm Edge tránh đánh sập Origin',
      shortTitle: 'Origin Shield',
      phase: 'solution',
      body: 'Khi báo vừa đăng tin nóng hoặc bạn vừa xóa cache, nếu **300 trạm Edge toàn cầu** cùng lúc bị `MISS` và đồng loạt đánh về Origin trong cùng 1 giây (**Cache Stampede**), Origin sẽ sập ngay! **Origin Shield** (Tiered Cache) đứng ở giữa gom 300 request đó lại thành **đúng 1 lần gọi về Origin** rồi phân phát ngược ra các Edge.',
      visibleNodes: ['user_vn', 'edge_vn', 'shield', 'origin'],
      highlight: ['shield'],
      packets: [
        { from: 'edge_vn', to: 'shield', type: 'request', label: '300 trạm Edge MISS → gom tại Shield' },
        { from: 'shield', to: 'origin', type: 'request', label: 'Chỉ 1 request duy nhất gọi Origin!' },
        { from: 'origin', to: 'shield', type: 'response', label: 'Lưu ở Shield, phát về 300 Edge' },
      ],
      metrics: { 'Request về Origin': 'Giảm từ 300 xuống 1', 'Cache Hit Ratio': 'Vượt 98%' },
    },
    {
      title: 'Bước 7: Cập nhật file mới không sợ dính bản cũ — Content Hash & Cache Purge',
      shortTitle: 'Xóa & Đổi tên',
      phase: 'solution',
      body: 'Nếu bạn sửa code `style.css` trên Origin nhưng Edge vẫn giữ bản cũ 30 ngày, giao diện khách sẽ bị vỡ! Hai chiến lược chuẩn Senior: **(1) Content Hashing** cho file tĩnh (`app.9f2a1c.js` kèm `max-age=31536000, immutable` — đổi code là đổi tên file, không bao giờ cần xóa cache!), và **(2) `s-maxage` + `stale-while-revalidate` + Purge API** cho trang HTML/API.',
      visibleNodes: ['user_vn', 'edge_vn', 'origin'],
      highlight: ['edge_vn', 'origin'],
      packets: [
        { from: 'origin', to: 'edge_vn', type: 'event', label: 'PURGE /news hoặc đổi tên app.9f2a.js' },
        { from: 'edge_vn', to: 'user_vn', type: 'response', label: 'Nhận bản mới ngay, vẫn HIT!' },
      ],
      metrics: { 'JS/CSS/Ảnh': 'Hash tên + immutable 1 năm', 'Trang tin/SP': 's-maxage + Purge API' },
      callouts: [
        {
          kind: 'changed',
          text: 'Phân biệt nhanh: **`max-age`** ra lệnh cho **trình duyệt**, còn **`s-maxage`** ra lệnh riêng cho **CDN (Shared Cache)** — giúp bạn xóa cache trên CDN ngay lập tức mà trình duyệt không giữ cứng bản cũ!',
        },
      ],
    },
    {
      title: 'Bước 8: Lá chắn chống DDoS 300 Gbps — và sai lầm để hở IP Origin!',
      shortTitle: 'Lá chắn DDoS',
      phase: 'solution',
      body: 'Nhờ mạng **BGP Anycast** toàn cầu, khi mạng Botnet bắn 300 Gbps rác DDoS vào tên miền của bạn, lưu lượng tự động bị xé nhỏ và hấp thụ tại hàng trăm trạm Edge trước khi kịp chạm tới Origin. Nhưng nếu Firewall trên Origin vẫn mở cổng `443` cho toàn Internet và kẻ xấu dò ra IP thật, chúng sẽ đánh vòng qua (**bypass**) CDN!',
      visibleNodes: ['attacker', 'edge_vn', 'origin'],
      highlight: ['attacker', 'edge_vn'],
      packets: [
        { from: 'attacker', to: 'edge_vn', type: 'error', label: '300 Gbps DDoS bị Edge xé nhỏ & chặn!' },
        { from: 'edge_vn', to: 'origin', type: 'request', label: 'Chỉ traffic sạch đi vào Origin' },
      ],
      metrics: { 'Phòng thủ biên': 'Hấp thụ DDoS tại 300 Edge', 'Khóa Origin': 'Whitelist IP CDN / Tunnel' },
      callouts: [
        {
          kind: 'myth',
          text: 'Cảnh giác: Chỉ bật Cloudflare màu cam là CHƯA đủ! Bạn bắt buộc cấu hình Firewall Origin chỉ cho phép dải IP của CDN (hoặc dùng **Cloudflare Tunnel**) và tách riêng máy chủ gửi Email (MX) ra IP khác.',
        },
      ],
    },
    {
      title: 'Bước 9: Tổng kết — Đưa dữ liệu tới sát người dùng, bảo vệ trọn vẹn Origin',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'CDN kết hợp **Edge PoP gần nhà**, **BGP Anycast**, **Origin Shield** và **HTTP Cache Header** chuẩn RFC 9111 giúp website vừa nhanh vượt giới hạn địa lý, vừa tiết kiệm 90%+ chi phí băng thông, vừa đứng vững trước DDoS. Hãy thử đo tỉ lệ Cache Hit ngay trong **Cache Simulator** ở Tab ④!',
      visibleNodes: ['user_vn', 'edge_vn', 'shield', 'origin'],
      highlight: ['edge_vn', 'shield'],
      packets: [
        { from: 'user_vn', to: 'edge_vn', type: 'response', label: 'HIT ~8 ms · An toàn & Siêu tốc' },
      ],
      metrics: { 'Thực hành ngay': 'Cache Simulator ở Tab ④' },
      callouts: [
        {
          kind: 'good',
          text: 'Nguyên tắc vàng bảo mật CDN: Luôn gắn **`Cache-Control: private, no-store`** cho mọi trang/API chứa dữ liệu cá nhân (ví tiền, hồ sơ, đơn hàng)!',
        },
      ],
    },
  ],
  theory: {
    intro:
      '**CDN (Content Delivery Network)** là mạng lưới hàng trăm cụm máy chủ phân tán đặt tại các nút giao mạng khắp thế giới để rút ngắn khoảng cách vật lý giữa nội dung và người dùng. Không chỉ là công cụ tăng tốc web, CDN ngày nay còn là lá chắn chống DDoS, WAF và điểm chấm dứt TLS đầu tiên của hầu hết mọi hệ thống Internet hiện đại.',
    beginnerAnalogy: {
      headline: 'CDN giống hệt chuỗi "cửa hàng tiện lợi WinMart / Circle K" đặt ngay đầu ngõ mỗi khu dân cư!',
      story:
        '- Nhà máy sản xuất sữa Vinamilk (**Origin Server**) nằm tận Bình Dương. Nếu mỗi sáng muốn uống 1 hộp sữa bạn phải lái xe từ Hà Nội vào tận Bình Dương mua thì mất cả ngày trời (độ trễ cao) và cổng nhà máy cũng tắc nghẽn xe cộ!\n- Thay vào đó, hãng mở hàng nghìn cửa hàng tiện lợi ngay đầu ngõ ở Hà Nội, Đà Nẵng, Cần Thơ (**CDN Edge PoP**).\n- Người đầu tiên hỏi mua vị sữa mới mà cửa hàng chưa nhập (**Cache MISS**): cửa hàng gọi về kho trung chuyển miền Bắc (**Origin Shield**) lấy 1 lần về xếp đầy kệ. 500 người hàng xóm tới sau chỉ đi bộ 2 phút ra đầu ngõ lấy ngay (**Cache HIT**) mà nhà máy ở Bình Dương không hề hay biết!\n- **GeoDNS / BGP Anycast** chính là bản đồ thông minh tự dẫn bạn ra đúng cửa hàng gần nhà nhất đang mở cửa.\n- Khi nhà máy đổi công thức sữa mới, họ báo thu hồi lô cũ trên kệ (**Cache Purge**) hoặc đổi hẳn mã bao bì mới (**Content Hashing**) để không ai mua nhầm hộp cũ!',
      mapping: [
        { realLife: 'Nhà máy sản xuất gốc đặt xa hàng nghìn km', techConcept: 'Origin Server', meaning: 'Máy chủ gốc của bạn nơi lưu dữ liệu thật và chạy logic ứng dụng.' },
        { realLife: 'Cửa hàng tiện lợi ngay đầu ngõ mỗi tỉnh thành', techConcept: 'CDN Edge PoP (Point of Presence)', meaning: 'Máy chủ biên đặt gần người dùng để trả ảnh, video, JS/CSS trong vài mili-giây.' },
        { realLife: 'Kho trung chuyển miền Bắc gom đơn thay cho nhà máy', techConcept: 'Origin Shield (Tiered Cache)', meaning: 'Lớp đệm trung gian gom hàng trăm Cache MISS từ các Edge thành 1 lần gọi về Origin.' },
        { realLife: 'Bản đồ tự dẫn bạn tới cửa hàng gần nhất đang mở cửa', techConcept: 'GeoDNS & BGP Anycast', meaning: 'Kỹ thuật định tuyến mạng giúp người dùng luôn nối tới Edge PoP gần và khỏe nhất.' },
        { realLife: 'Thu hồi lô sữa cũ hoặc in bao bì mã mới phân biệt ngay', techConcept: 'Cache Purge & Content Hashing', meaning: 'Hai cách chuẩn để cập nhật nội dung mới mà người dùng không bị dính bản cache cũ.' },
      ],
    },
    sections: [
      {
        heading: '1. Giới hạn vật lý: Vì sao mạng cáp quang 1 Gbps vẫn không thắng nổi khoảng cách?',
        paragraphs: [
          'Nhiều người mới nhầm lẫn giữa **Băng thông (Bandwidth — độ rộng ống nước, tính bằng Mbps/Gbps)** và **Độ trễ (Latency — thời gian giọt nước đầu tiên đi hết ống, tính bằng ms)**. Nâng gói mạng từ 100 Mbps lên 1 Gbps giúp bạn tải 1 file phim 10 GB nhanh hơn, nhưng **không làm rút ngắn được 1 mili-giây nào** thời gian gói tin đi từ Hà Nội sang Virginia (Mỹ)!',
          'Ánh sáng truyền trong sợi cáp quang thủy tinh có vận tốc khoảng **200.000 km/giây** (bằng ~2/3 tốc độ ánh sáng trong chân không). Với quãng đường cáp biển vòng vèo ~14.000 km từ Việt Nam sang Mỹ, chỉ riêng thời gian vật lý đi-về (1 RTT) đã tối thiểu `28.000 / 200.000 = 140 ms`, cộng thêm thời gian qua hàng chục router trung gian sẽ đạt **~200–250 ms**. Chỉ có cách đặt máy chủ **CDN Edge PoP** gần người dùng (cách vài chục km trong nước) mới cắt được RTT xuống còn **5–15 ms**!',
        ],
      },
      {
        heading: '2. So sánh GeoDNS và BGP Anycast — Hai cơ chế dẫn đường về trạm gần nhất',
        paragraphs: [
          'Làm thế nào mà cùng một tên miền `cdn.shop.vn` lại dẫn người ở Hà Nội tới máy chủ tại Hà Nội, còn du học sinh ở Tokyo tới máy chủ tại Tokyo? Internet vận hành dựa trên hai kỹ thuật kinh điển sau:',
        ],
        table: {
          headers: ['Tiêu chí', 'GeoDNS (Định tuyến tầng DNS)', 'BGP Anycast (Định tuyến tầng IP / Router)'],
          rows: [
            ['Cách hoạt động', 'Máy chủ DNS tra vị trí địa lý của DNS Resolver để trả về **IP khác nhau** cho từng vùng miền', 'Tất cả 300 trạm Edge trên toàn cầu quảng bá **CHUNG 1 địa chỉ IP duy nhất**; giao thức định tuyến BGP tự đẩy gói tin tới trạm gần nhất'],
            ['Tốc độ chuyển đổi khi 1 trạm sập (Failover)', 'Chậm hơn (phụ thuộc DNS TTL cache, mất 30 giây – vài phút)', 'Gần như tức thì (vài giây) khi router rút tuyến BGP của trạm gặp sự cố'],
            ['Khả năng chịu DDoS', 'Kẻ tấn công có thể dồn toàn bộ hỏa lực vào IP riêng của 1 trạm', 'Cực mạnh: lưu lượng DDoS từ botnet toàn cầu tự bị phân tán và hấp thụ đều tại hàng trăm trạm Edge'],
            ['Độ chính xác vị trí', 'Dễ lệch nếu user VN dùng DNS nước ngoài nhưng thiếu EDNS Client Subnet (ECS)', 'Đi theo đường mạng thực tế (đôi khi BGP ưu tiên chi phí hợp đồng ISP hơn khoảng cách km đường chim bay)'],
            ['Ứng dụng thực tế', 'AWS Route 53 Geolocation, một số nền tảng Video Streaming lớn', 'Cloudflare (`1.1.1.1`), Google Public DNS (`8.8.8.8`), Fastly, AWS CloudFront'],
          ],
        },
      },
      {
        heading: '3. Đọc vị các trạng thái `cf-cache-status` và vai trò Origin Shield',
        paragraphs: [
          'Khi kiểm tra Response Header của một website dùng Cloudflare (hoặc `X-Cache` trên AWS CloudFront), bạn sẽ thấy trạng thái quyết định xem request đó có đang thực sự được tăng tốc hay không:',
        ],
        table: {
          headers: ['Trạng thái (`cf-cache-status`)', 'Ý nghĩa kỹ thuật', 'Có gọi về Origin Server không?'],
          rows: [
            ['**`HIT`**', 'Tìm thấy bản sao hợp lệ ngay trong bộ nhớ đệm của Edge PoP và trả về ngay lập tức', 'Không (tối ưu nhất!)'],
            ['**`MISS`**', 'Chưa có trong cache tại Edge này → kéo từ Origin (hoặc Shield) rồi lưu lại cho lần sau', 'Có (1 lần)'],
            ['**`EXPIRED`**', 'Bản sao cũ đã quá hạn TTL → Edge hỏi lại Origin (có thể nhận `304 Not Modified`) và cập nhật lại', 'Có (kiểm tra lại)'],
            ['**`STALE`**', 'Trả ngay bản hơi cũ cho khách nhờ `stale-while-revalidate` (hoặc khi Origin chết) để khách không phải chờ', 'Cập nhật ngầm ở nền'],
            ['**`BYPASS` / `DYNAMIC`**', 'Bỏ qua cache (do header `private, no-store`, phương thức `POST`, hoặc đường dẫn động mặc định không cache)', 'Có (đi thẳng Origin)'],
          ],
        },
      },
      {
        heading: '4. Điều khiển CDN chính xác bằng HTTP Header chuẩn RFC 9111',
        paragraphs: [
          'Kỹ sư hệ thống điều khiển toàn bộ hành vi cache của cả trình duyệt lẫn CDN thông qua bộ header chuẩn. Sai một từ khóa (như nhầm `public` thay vì `private` hay quên `s-maxage`) có thể gây hậu quả nghiêm trọng. Dưới đây là 3 mẫu cấu hình chuẩn mực nhất trong thực tế:',
        ],
        code: {
          language: 'http',
          caption: '3 mẫu Cache-Control chuẩn mực cho Tệp tĩnh có hash, Trang tin/Sản phẩm, và API riêng tư',
          content: `# 1. JS, CSS, Ảnh đã gắn mã băm trong tên (VD: main.8f3c2a.js) → Cache vĩnh viễn 1 năm!
HTTP/2 200 OK
Cache-Control: public, max-age=31536000, immutable
cf-cache-status: HIT

# 2. Trang HTML tin tức / chi tiết sản phẩm → Trình duyệt không cache cứng, CDN cache 60s
#    Từ giây 61 đến giây 360, CDN vẫn trả bản stale tức thì và âm thầm làm mới ở nền!
HTTP/2 200 OK
Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300
cf-cache-status: HIT
Age: 42

# 3. API chứa dữ liệu cá nhân (/api/v1/wallet, /profile) → CẤM TUYỆT ĐỐI CDN cache!
HTTP/2 200 OK
Cache-Control: private, no-store
cf-cache-status: BYPASS`,
        },
      },
      {
        heading: '5. Bảo vệ Origin Server & Tại sao CDN tăng tốc được cả API động không thể cache?',
        paragraphs: [
          'Một câu hỏi phỏng vấn Senior cực hay: *"Với API `POST /api/checkout` không bao giờ cache được, đi qua CDN có bị chậm hơn đi thẳng về Origin không?"* Câu trả lời là ngược lại — thường **nhanh hơn đáng kể** nhờ 2 cơ chế: **(1) Edge TLS Termination**: bắt tay TCP + TLS 1.3 diễn ra ngay tại trạm Hà Nội chỉ mất ~16 ms thay vì 2 RTT × 220 ms = 440 ms về tận Mỹ; và **(2) Persistent Connections & Backbone Routing**: trạm Edge luôn giữ sẵn kết nối TCP/HTTP2 đã mở nóng từ trước chạy trên tuyến cáp riêng tối ưu về Origin.',
          'Về mặt bảo mật, để CDN phát huy tối đa sức mạnh chống DDoS, bạn phải khóa chặt đường vòng (**Origin Protection**): cấu hình Security Group / Firewall trên Origin chỉ cho phép cổng `80/443` nhận kết nối từ dải IP công khai của CDN (hoặc dùng **Cloudflare Tunnel** không mở bất kỳ cổng public nào), kết hợp xác thực hai chiều **Authenticated Origin Pulls (mTLS)**.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa rò rỉ dữ liệu cá nhân do Cache nhầm trang đăng nhập (Web Cache Deception)',
        scenario: 'Lập trình viên cấu hình quy tắc CDN "Cache Everything" cho toàn bộ tên miền hoặc cache dựa theo đuôi `.css` (kẻ xấu dụ nạn nhân bấm vào `shop.vn/profile/avatar.css` mà server vẫn trả về HTML trang hồ sơ cá nhân!).',
        impact: 'Anh A vào xem số dư ví và số CCCD → CDN lưu nguyên bản HTML chứa thông tin anh A lại → Chị B vào sau nhận ngay **Cache HIT** chứa trọn vẹn dữ liệu riêng tư của anh A!',
        mitigation: 'Mọi response chứa dữ liệu riêng tư BẮT BUỘC trả `Cache-Control: private, no-store`. Không bao giờ dùng "Cache Everything" đè lên các route có `Cookie` / `Authorization`, và không để server trả HTML hồ sơ cho các URL đuôi file tĩnh không tồn tại.',
      },
      {
        title: 'Cache Key bị phân mảnh 100% vì tham số quảng cáo (`?fbclid=...`, `?utm_source=...`)',
        scenario: 'Đội Marketing chạy chiến dịch Facebook Ads dẫn 50.000 người/phút vào `shop.vn/flash-sale?fbclid=IwAR3x9...`. Facebook gắn cho MỖI người dùng một chuỗi `fbclid` hoàn toàn ngẫu nhiên!',
        impact: 'Vì CDN mặc định tính nguyên cả chuỗi query string vào **Cache Key**, 50.000 người tạo thành 50.000 URL khác nhau → **50.000 lần Cache MISS** đổ thẳng vào Origin Server gây sập ngay trong 30 giây!',
        mitigation: 'Cấu hình **Cache Key Normalization / Query String Allowlist** trên CDN để bỏ qua toàn bộ tham số tracking (`fbclid`, `gclid`, `utm_*`) khi tính khóa cache.',
      },
      {
        title: 'Vô hiệu hóa hoàn toàn CDN do lộ IP thật của Origin Server',
        scenario: 'Website đã bật Cloudflare che IP, nhưng máy chủ Web lại chạy chung mail server gửi email xác nhận đơn hàng (hoặc vẫn giữ bản ghi DNS cũ `ftp.shop.vn`, `mail.shop.vn` trỏ vào cùng IP).',
        impact: 'Kẻ tấn công chỉ cần đăng ký 1 tài khoản, mở phần "Show Original" của email xác nhận để xem header `Received:` hoặc tra lịch sử DNS là lấy ngay IP thật của Origin rồi bắn DDoS trực tiếp — bỏ qua toàn bộ lá chắn CDN!',
        mitigation: 'Tách dịch vụ gửi email sang nhà cung cấp chuyên dụng (AWS SES, Resend, SendGrid), đổi IP Origin mới nếu từng bị lộ, và khóa Firewall Origin chỉ chấp nhận dải IP của CDN (hoặc dùng Cloudflare Tunnel).',
      },
      {
        title: 'Hiệu ứng đàn voi chạy (**Cache Stampede**) khi hàng triệu người cùng chạm lúc hết TTL',
        scenario: 'Trang chủ báo điện tử có `s-maxage=60`. Đúng giây thứ 61 khi cache vừa hết hạn, có 5.000 độc giả cùng tải trang trong cùng 100 mili-giây.',
        impact: 'Nếu không có cơ chế gộp request, hàng trăm kết nối MISS đồng loạt xuyên qua CDN đánh thẳng vào Origin gây tăng vọt CPU DB.',
        mitigation: 'Bật **Origin Shield (Tiered Cache)**, bật **Request Coalescing / Collapsed Forwarding** (Edge giữ 4.999 request chờ 1 request đầu đi lấy xong rồi trả chung), và dùng **`stale-while-revalidate`** để làm mới êm ái ở chế độ nền.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách triển khai bản giao diện JS/CSS mới không bị dính cache cũ',
        junior: 'Giữ nguyên tên file `bundle.js`, mỗi lần deploy xong lại bấm nút "Purge Everything" trên Cloudflare (xóa sạch hàng trăm GB ảnh đang HIT tốt khiến tải Origin tăng vọt) mà khách vẫn bị lỗi phải bấm `Ctrl + F5`.',
        senior: 'Dùng **Content Hashing** từ Vite/Webpack (`bundle.7a91e2.js`) kèm `Cache-Control: public, max-age=31536000, immutable`, chỉ giữ `index.html` có `max-age=0, must-revalidate`. Deploy có hiệu lực tức thì 100% mà không bao giờ cần Purge!',
      },
      {
        topic: 'Phân biệt `max-age` và `s-maxage` cho trang nội dung hay thay đổi',
        junior: 'Đặt `Cache-Control: public, max-age=3600` cho trang chi tiết sản phẩm → phát hiện đăng nhầm giá 10 triệu thành 1 triệu, sửa xong và Purge CDN rồi nhưng trình duyệt khách vẫn giữ nguyên bản giá sai suốt 1 tiếng!',
        senior: 'Đặt `Cache-Control: public, max-age=0, s-maxage=3600`: chỉ cho **CDN (Shared Cache)** giữ 1 giờ (vì ta kiểm soát Purge được ngay trong 1 giây), còn trình duyệt luôn hỏi lại CDN nên cập nhật tức thì.',
      },
      {
        topic: 'Xử lý tham số theo dõi quảng cáo trên URL sản phẩm',
        junior: 'Để mặc định Cache Key theo toàn bộ URL đầy đủ, tới lúc chạy Facebook Ads mới ngỡ ngàng thấy tỉ lệ Cache Hit tụt từ 95% xuống 2%.',
        senior: 'Chủ động cấu hình **Cache Key Allowlist** chỉ giữ lại các query thật sự thay đổi nội dung (như `?page=`, `?sort=`), loại sạch `fbclid`, `gclid`, `utm_*`.',
      },
      {
        topic: 'Bảo mật máy chủ Origin phía sau CDN',
        junior: 'Chỉ trỏ bản ghi DNS sang Cloudflare bật đám mây màu cam rồi để trống cổng `80/443` trên Firewall Origin.',
        senior: 'Khóa cứng Firewall / Security Group trên Origin chỉ cho phép dải IP chính thức của CDN (kèm mTLS Authenticated Origin Pulls) hoặc chạy **Cloudflare Tunnel** đóng hoàn toàn cổng inbound.',
      },
    ],
    myths: [
      {
        myth: 'CDN chỉ dùng để cache ảnh, video và file JS/CSS tĩnh — còn API hay trang web động thì hoàn toàn vô ích.',
        truth:
          'Hoàn toàn sai! CDN hiện đại cache rất tốt các **API đọc nhiều ít đổi** (danh mục sản phẩm, bảng giá, tin tức) với TTL 10–60 giây kèm `stale-while-revalidate`, chạy code trực tiếp tại biên (Edge Workers), và tăng tốc ngay cả API `POST` không cache được nhờ **TLS Termination ngay tại Edge**!',
      },
      {
        myth: 'Cứ bật CDN (Cloudflare) lên là máy chủ gốc chắc chắn bất khả xâm phạm trước mọi cuộc tấn công DDoS.',
        truth:
          'Chỉ đúng khi bạn **khóa Firewall Origin** chỉ nhận kết nối từ CDN và không để lộ IP thật qua bản ghi MX/email/lịch sử DNS. Nếu lộ IP thật và cổng `443` vẫn mở, kẻ xấu đánh thẳng vào Origin dễ dàng bỏ qua CDN!',
      },
      {
        myth: 'Gọi API Purge CDN xong là 100% người dùng đang mở web sẽ lập tức thấy nội dung mới.',
        truth:
          'Purge CDN chỉ xóa bản sao trên máy chủ Edge của CDN — nó **không thể thò tay vào ổ cứng máy tính/điện thoại người dùng** để xóa Browser Cache! Muốn kiểm soát tức thời, phải đặt `max-age=0` (hoặc nhỏ) và dùng `s-maxage` cho CDN.',
      },
      {
        myth: 'Mạng Internet cáp quang nhà tôi tốc độ tới 1 Gbps rồi nên không cần CDN làm gì.',
        truth:
          'Băng thông 1 Gbps không thay đổi được tốc độ ánh sáng trong sợi cáp quang đi-về 14.000 km sang Mỹ (~220 ms/RTT). Khi tải 1 trang web có nhiều vòng bắt tay và tài nguyên nối tiếp, độ trễ vật lý mới là thứ quyết định cảm giác nhanh hay chậm!',
      },
    ],
    references: [
      { label: 'MDN Web Docs — HTTP Caching & Cache-Control Directives', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching' },
      { label: 'Cloudflare Docs — Default Cache Behavior & cf-cache-status', url: 'https://developers.cloudflare.com/cache/concepts/cache-responses/' },
      { label: 'RFC 9111 — HTTP Caching Standard', url: 'https://datatracker.ietf.org/doc/html/rfc9111' },
      { label: 'Cloudflare Learning — What is BGP Anycast?', url: 'https://www.cloudflare.com/learning/cdn/glossary/anycast-network/' },
    ],
  },
  realWorld: [
    {
      app: 'YouTube / Netflix / Báo điện tử tại Việt Nam',
      tag: 'Edge Cache nội địa chống đứt cáp',
      title: 'Xem video 4K YouTube siêu mượt ngay cả khi 3 tuyến cáp quang biển AAG/APG gặp sự cố',
      story:
        'Google đặt hàng loạt tủ máy chủ **Google Global Cache (GGC)** (và Netflix đặt cụm **Open Connect Appliances**) ngay bên trong mạng lưới của Viettel, VNPT, FPT tại Hà Nội, Đà Nẵng và TP.HCM. Các video phổ biến được tải đúng 1 lần từ nước ngoài về ổ cứng nội địa — nhờ đó hàng chục triệu người Việt xem YouTube 4K với độ trễ dưới 10 ms mà gần như không tiêu tốn dung lượng cáp quang biển quốc tế.',
      takeaway: 'Đưa bộ nhớ đệm vào sát bên trong nhà mạng (ISP Edge) đánh bại cùng lúc cả độ trễ địa lý lẫn rủi ro đứt cáp quốc tế.',
    },
    {
      app: 'Chiến dịch Facebook Ads của sàn TMĐT Việt Nam',
      tag: 'Sự cố phân mảnh Cache Key',
      title: 'Tỉ lệ Cache Hit tụt từ 96% về 1% khiến Origin sập chỉ vì tham số `?fbclid=`',
      story:
        'Trong một đợt khuyến mãi lớn, đội Marketing đổ lưu lượng quảng cáo Facebook khổng lồ vào trang landing page đã cấu hình Cloudflare CDN. Chỉ 2 phút sau khi lên chiến dịch, máy chủ Origin CPU chạm 100% và website ngưng hoạt động. Khi kiểm tra log, kỹ sư phát hiện mọi URL đều gắn mã `?fbclid=...` độc nhất cho từng tài khoản Facebook khiến Cloudflare coi mỗi khách là 1 Cache Key riêng biệt. Sau khi cấu hình quy tắc bỏ qua query string marketing trong Cache Key, tỉ lệ HIT vọt lại lên 98% và CPU Origin tụt ngay về 8%.',
      takeaway: 'Luôn kiểm tra kỹ các tham số tracking (`fbclid`, `gclid`, `utm_*`) trong cấu hình Cache Key trước mọi chiến dịch quảng cáo lớn.',
    },
    {
      app: 'Cloudflare & Các hệ thống chống DDoS toàn cầu',
      tag: 'BGP Anycast & Khóa Origin',
      title: 'Hấp thụ đợt tấn công hàng chục triệu request/giây nhờ chia nhỏ tải trên 300 thành phố',
      story:
        'Nhờ sử dụng **BGP Anycast**, các cuộc tấn công DDoS khổng lồ xuất phát từ hàng trăm nghìn thiết bị IoT bị nhiễm mã độc trên khắp thế giới tự động bị router Internet đẩy vào trạm Edge gần từng bot nhất để xử lý cục bộ, không thể gom lại đánh vào 1 điểm duy nhất. Tuy nhiên, rất nhiều doanh nghiệp vẫn bị sập dù đã mua gói chống DDoS đắt tiền chỉ vì quên đổi IP Origin cũ từng bị lưu lại trên các công cụ lịch sử DNS hoặc lộ qua header email.',
      takeaway: 'Sức mạnh chống DDoS của CDN chỉ phát huy trọn vẹn khi Origin được ẩn kín tuyệt đối và khóa chặt Firewall.',
    },
  ],
  lab: {
    summary: 'Tự tay kiểm tra trạm Edge PoP đang phục vụ bạn (mã sân bay `HAN`/`SGN`/`SIN`), soi header `cf-cache-status` và `age` bằng `curl.exe` trên Windows PowerShell, sau đó mô phỏng tỉ lệ Cache Hit và Origin Shield trong **Cache Simulator** ở Tab ④.',
    tools: ['Windows PowerShell', 'curl.exe', 'Cache Simulator'],
    steps: [
      {
        title: 'Bước 1: Kiểm tra trạm CDN Edge gần bạn nhất (mã sân bay HAN / SGN / SIN)',
        instruction: 'Gọi tới endpoint chẩn đoán công khai của Cloudflare để xem BGP Anycast đang dẫn kết nối của bạn tới trung tâm dữ liệu ở Hà Nội (`HAN`), TP.HCM (`SGN`) hay Singapore (`SIN`).',
        command: 'curl.exe -s https://www.cloudflare.com/cdn-cgi/trace',
        expectedOutput: 'fl=...\nh=www.cloudflare.com\ncolo=HAN\nhttp=http/2\ntls=TLSv1.3',
        tip: 'Trường `colo=` là mã sân bay quốc tế IATA của trạm Edge PoP đang trực tiếp tiếp đón bạn. Nếu đang ở Việt Nam mà thấy `HAN` hoặc `SGN`, gói tin của bạn thậm chí không cần ra nước ngoài!',
      },
      {
        title: 'Bước 2: Soi `cf-cache-status: HIT`, `cache-control` và `age` của một thư viện JS tĩnh',
        instruction: 'Dùng `curl.exe -I` xem header của thư viện `lodash` trên `cdnjs.cloudflare.com` để kiểm chứng chiến lược cache 1 năm cho file tĩnh.',
        command: 'curl.exe -I https://cdnjs.cloudflare.com/ajax/libs/lodash.js/4.17.21/lodash.min.js',
        expectedOutput: 'HTTP/2 200\ncache-control: public, max-age=30672000\ncf-cache-status: HIT\nage: 14820',
        tip: 'Header `age: 14820` cho biết bản sao này đã nằm sẵn trên ổ đĩa của trạm Edge suốt 14.820 giây (~4 tiếng) mà không cần phiền tới Origin Server!',
      },
      {
        title: 'Bước 3: Kiểm chứng hành vi Query String (`?fbclid=test123`) trên CDN',
        instruction: 'Thử gắn thêm tham số giả `?fbclid=test123` vào cuối URL và quan sát `cf-cache-status` xem CDN có chuẩn hóa (bỏ qua query) hay bị tính thành một Cache Key khác.',
        command: 'curl.exe -I "https://cdnjs.cloudflare.com/ajax/libs/lodash.js/4.17.21/lodash.min.js?fbclid=test123"',
        expectedOutput: 'HTTP/2 200\ncf-cache-status: HIT\ncache-control: public, max-age=30672000',
        tip: 'Các CDN cấu hình chuẩn như `cdnjs` bỏ qua query string thừa để giữ trạng thái `HIT` — trái ngược với mặc định dễ gây sập Origin nếu bạn quên cấu hình Cache Key cho trang web riêng của mình!',
      },
      {
        title: 'Bước 4: Đo chi tiết độ trễ DNS, TCP, TLS và TTFB tới trạm Edge gần nhà',
        instruction: 'Dùng cờ `-w` của `curl.exe` để đo chính xác thời gian bắt tay TCP/TLS và nhận byte đầu tiên (TTFB) tại trạm Edge Việt Nam — so sánh với ~220 ms nếu phải đi thẳng tới Mỹ!',
        command: 'curl.exe -s -o NUL -w "DNS:%{time_namelookup}s TCP:%{time_connect}s TLS:%{time_appconnect}s TTFB:%{time_starttransfer}s\n" https://www.cloudflare.com',
        expectedOutput: 'DNS:0.012s TCP:0.021s TLS:0.045s TTFB:0.068s',
      },
      {
        title: 'Bước 5: Mô phỏng tỉ lệ Cache Hit, TTL & Origin Shield trong Cache Simulator',
        instruction: 'Chuyển sang giao diện **Cache Simulator** ngay trong Tab ④, thử thay đổi TTL và quan sát lượng request đi về Origin giảm mạnh như thế nào khi tỉ lệ Cache Hit tăng lên trên 90%.',
      },
    ],
    reflectionQuestions: [
      'Con số trong header `Age: 14820` do CDN trả về mang ý nghĩa gì, và làm sao kết hợp nó với `max-age` để biết bản cache còn sống được bao lâu nữa?',
      'Vì sao khi bạn sửa lỗi chính tả trên trang HTML có `Cache-Control: public, max-age=3600` rồi bấm Purge trên Cloudflare, nhiều khách hàng vẫn tiếp tục thấy bản cũ suốt 1 tiếng?',
      'Nếu máy chủ Web Origin đặt sau Cloudflare lại cài chung dịch vụ gửi Email đi trên cùng 1 IP, kẻ tấn công sẽ lợi dụng điều đó để vô hiệu hóa CDN như thế nào?',
      'Sự khác biệt lớn nhất về tốc độ Failover và khả năng chống DDoS giữa **GeoDNS** và **BGP Anycast** là gì?',
    ],
  },
  quiz: [
    {
      id: 'm7-03-q1',
      kind: 'single',
      prompt: 'Khi kiểm tra HTTP Response Header từ Cloudflare thấy `cf-cache-status: HIT`, điều đó cho biết điều gì?',
      options: [
        'Trạm Edge CDN đã có sẵn bản sao hợp lệ và trả trực tiếp mà không cần gọi về Origin',
        'Yêu cầu đã đi qua thành công lớp lọc tường lửa WAF tại biên và được chuyển tiếp thẳng về Origin',
        'Trình duyệt người dùng vừa đọc lại tệp từ ổ cứng cục bộ nên không gửi gói tin lên trạm Edge',
        'Origin Server vừa đẩy chủ động phiên bản mới lên trạm Edge ngay trước thời điểm gọi',
      ],
      correctIndex: 0,
      explanation: '`HIT` nghĩa là dữ liệu được phục vụ trực tiếp từ bộ nhớ đệm của trạm Edge gần người dùng, giảm độ trễ tối đa và không tạo tải lên Origin.',
    },
    {
      id: 'm7-03-q2',
      kind: 'single',
      prompt: 'Vai trò cốt lõi của **Origin Shield** (Tiered Cache) trong kiến trúc CDN là gì?',
      options: [
        'Lớp tường lửa WAF đặt trước Origin để giải mã TLS và chặn các cuộc tấn công SQL Injection từ Internet',
        'Cơ chế tự động nén ảnh và hạ độ phân giải video tại trạm Edge nhằm tiết kiệm băng thông cho Origin',
        'Hệ thống dự phòng DNS tự động chuyển lưu lượng sang nhà cung cấp CDN thứ hai khi Origin gặp lỗi',
        'Lớp đệm trung gian gom Cache MISS từ hàng trăm trạm Edge thành số ít request về Origin',
      ],
      correctIndex: 3,
      explanation: 'Nếu không có Origin Shield, 300 trạm Edge cùng bị MISS sẽ đồng loạt đánh vào Origin gây Cache Stampede; Origin Shield gom chúng lại thành 1 lần gọi về gốc.',
    },
    {
      id: 'm7-03-q3',
      kind: 'incident',
      context: 'Một chiến dịch quảng cáo Facebook đổ 50.000 lượt truy cập/phút vào trang sản phẩm `shop.vn/deal?fbclid=<chuỗi_ngẫu_nhiên>`. Dù đã bật Cloudflare CDN, tỉ lệ Cache Hit vẫn tụt xuống 1% và Origin Server bị sập!',
      prompt: 'Nguyên nhân nào đã vô hiệu hóa lớp cache CDN trong chiến dịch này?',
      options: [
        'Cloudflare mặc định tắt hoàn toàn bộ nhớ đệm đối với mọi yêu cầu có header `Referer` đến từ mạng xã hội Facebook',
        'Mỗi `?fbclid=...` khác nhau tạo ra một Cache Key riêng biệt khiến mọi lượt truy cập bị Cache MISS',
        'Lưu lượng quảng cáo 50.000 lượt/phút vượt dung lượng RAM của trạm Edge nên CDN buộc phải bỏ qua lớp bộ nhớ đệm',
        'URL chứa dấu hỏi `?` không được phép nén bằng Brotli nên trình duyệt gửi kèm `Cache-Control: no-cache`',
      ],
      correctIndex: 1,
      explanation: 'CDN mặc định tính cả query string vào Cache Key. Cần cấu hình Cache Key Normalization bỏ qua các tham số tracking (`fbclid`, `gclid`, `utm_*`) để 50.000 người dùng chung 1 bản cache.',
    },
    {
      id: 'm7-03-q4',
      kind: 'single',
      prompt: 'Điểm đặc biệt nhất của **BGP Anycast** so với **GeoDNS** là gì?',
      options: [
        'BGP Anycast trả về nhiều địa chỉ IP khác nhau trong bản ghi DNS A tùy theo vị trí địa lý của Recursive Resolver',
        'GeoDNS chuyển hướng lưu lượng khi 1 trạm sập nhanh hơn Anycast vì không phải chờ hội tụ bảng định tuyến mạng',
        'Nhiều trạm Edge toàn cầu cùng quảng bá chung 1 IP và router Internet tự dẫn gói tin tới trạm gần nhất',
        'BGP Anycast chỉ áp dụng cho lưu lượng UDP/HTTP3, còn kết nối TCP truyền thống vẫn bắt buộc dùng GeoDNS',
      ],
      correctIndex: 2,
      explanation: 'Anycast chia sẻ duy nhất 1 IP trên toàn cầu (như `1.1.1.1`), nhờ BGP chọn tuyến ngắn nhất, phân tán DDoS tự nhiên và failover cực nhanh trong vài giây.',
    },
    {
      id: 'm7-03-q5',
      kind: 'single',
      prompt: 'Header nào sau đây là chuẩn mực an toàn tuyệt đối cho API `/api/v1/wallet` trả về số dư tài khoản cá nhân của người dùng?',
      options: [
        '`Cache-Control: public, max-age=3600`',
        '`Cache-Control: public, max-age=0, must-revalidate`',
        '`Cache-Control: private, no-store`',
        '`Cache-Control: public, s-maxage=60, stale-while-revalidate=300`',
      ],
      correctIndex: 2,
      explanation: '`private, no-store` cấm tuyệt đối CDN cũng như mọi bộ nhớ đệm chia sẻ lưu lại thông tin riêng tư, nhạy cảm của từng cá nhân.',
    },
    {
      id: 'm7-03-q6',
      kind: 'incident',
      context: 'Một lập trình viên bật quy tắc "Cache Everything" trên CDN cho toàn bộ website thương mại điện tử nhưng quên gắn `Cache-Control: private, no-store` trên trang `/account`. Ngay sau đó, khách hàng B đăng nhập vào `/account` lại nhìn thấy họ tên, địa chỉ và lịch sử đơn hàng của khách hàng A!',
      prompt: 'Đây là lỗ hổng gì và nguyên tắc khắc phục dứt điểm là gì?',
      options: [
        'Lỗi cache nhầm dữ liệu cá nhân trên CDN → gắn `Cache-Control: private, no-store` và bỏ cache khi có `Cookie`',
        'Lỗi rò rỉ khóa phiên trên Reverse Proxy → xoay vòng chứng chỉ TLS và bật `Strict-Transport-Security` trên toàn bộ tên miền',
        'Lỗi trùng mã phiên do thuật toán sinh Cookie yếu → tăng độ dài chuỗi session ID và giảm thời gian sống của DNS TTL',
        'Lỗi bộ nhớ đệm trình duyệt không tự xóa khi đăng xuất → thêm `Clear-Site-Data` và gọi API Purge toàn bộ tên miền',
      ],
      correctIndex: 0,
      explanation: 'CDN là bộ nhớ đệm dùng chung (Shared Cache) cho mọi khách. Nếu cache nhầm response cá nhân hóa của khách A, mọi khách truy cập sau sẽ nhận lại đúng dữ liệu riêng tư đó!',
    },
  ],
  interview: [
    {
      question: 'Giải thích cơ chế `stale-while-revalidate` trong `Cache-Control` và vì sao nó cực kỳ mạnh mẽ khi kết hợp với CDN?',
      answer:
        'Ví dụ `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300`: trong 60 giây đầu, CDN trả bản tươi ngay lập tức. Từ giây 61 đến giây 360, khi có người truy cập, CDN vẫn trả ngay bản hơi cũ (stale) trong ~8 ms để người dùng **không bao giờ phải chờ Origin**, đồng thời **âm thầm gọi về Origin ở chế độ nền** để làm tươi bộ nhớ đệm cho các lượt truy cập tiếp theo.',
    },
    {
      question: 'Làm sao ngăn kẻ tấn công dò ra IP thật của Origin Server và bắn DDoS vòng qua (bypass) lớp bảo vệ của Cloudflare CDN?',
      answer:
        'Cần triển khai đồng bộ 3 lớp: (1) Khóa Firewall / Security Group trên Origin chỉ cho phép cổng `80/443` nhận kết nối từ dải IP công khai chính thức của Cloudflare (hoặc dùng **Cloudflare Tunnel** đóng 100% cổng inbound); (2) Bật **Authenticated Origin Pulls (mTLS)** để Origin xác thực chứng chỉ của chính Cloudflare; (3) Tách riêng mail server (MX) sang bên thứ 3 và đổi sang IP Origin mới sạch hoàn toàn nếu IP cũ từng bị lưu trong lịch sử DNS.',
    },
    {
      question: 'Tại sao sử dụng CDN vẫn giúp tăng tốc đáng kể ngay cả với các API động không thể cache (ví dụ `POST /api/checkout`)?',
      answer:
        'Nhờ 2 tối ưu ở tầng mạng và truyền tải: (1) **Edge TLS Termination** — toàn bộ quá trình bắt tay 3 bước TCP và bắt tay TLS 1.3 diễn ra ngay tại trạm Edge gần nhà người dùng (~16 ms) thay vì vượt đại dương 2 RTT (~440 ms) tới Origin; (2) **Persistent Connections & Private Backbone** — Edge duy trì sẵn các kết nối TCP/HTTP2 đã làm nóng tới Origin trên hạ tầng cáp riêng tối ưu độ trễ và tránh mất gói.',
    },
  ],
  deliverable: {
    title: 'Thiết kế chiến lược Cache-Control, chuẩn hóa Cache Key & bảo vệ Origin cho website TMĐT dùng CDN',
    brief: `Bạn phụ trách cấu hình CDN cho website \`shop.vn\` gồm 3 nhóm đường dẫn:
1) Tệp JS/CSS/Ảnh tĩnh đã gắn mã băm từ Vite: \`/assets/main.4c8a1f.js\`
2) Trang chi tiết sản phẩm (giá và tồn kho có thể đổi vài phút/lần, thường chạy quảng cáo Facebook gắn \`?fbclid=\`): \`/products/iphone-16\`
3) API thông tin ví tiền & đơn hàng cá nhân: \`/api/v1/wallet\`

Hãy viết:
- Header \`Cache-Control\` chuẩn xác nhất cho từng đường dẫn (1, 2, 3) và giải thích cách cập nhật nội dung mới không dính bản cũ.
- Cách xử lý tham số \`?fbclid=\` / \`?utm_*\` để giữ tỉ lệ Cache Hit trên 95%.
- Quy tắc Firewall / kiến trúc bảo vệ Origin chống tấn công DDoS bypass CDN.`,
    rubric: [
      '25% Đặt chính xác `Cache-Control: public, max-age=31536000, immutable` cho tài nguyên có hash tên và giải thích không cần Purge',
      '25% Đặt chuẩn `public, max-age=0, s-maxage=..., stale-while-revalidate=...` (kèm Purge theo URL khi đổi giá) cho `/products/*` và `private, no-store` cho `/api/v1/wallet`',
      '25% Nêu đúng kỹ thuật **Cache Key Normalization** loại bỏ `fbclid`/`utm_*` và kết hợp **Origin Shield** chống Cache Stampede',
      '25% Trình bày đủ biện pháp khóa Firewall Origin chỉ cho IP CDN (hoặc Tunnel) + tách IP gửi Email (MX) chống lộ IP thật',
    ],
    sampleSolution: `- **1) \`/assets/main.4c8a1f.js\`:**
  \`Cache-Control: public, max-age=31536000, immutable\`
  → Lưu đệm vĩnh viễn 1 năm ở cả trình duyệt lẫn CDN. Khi deploy bản mới, Vite sinh tên file hash mới (\`main.9b2e0d.js\`) nên không bao giờ cần Purge cache!
- **2) \`/products/iphone-16\`:**
  \`Cache-Control: public, max-age=0, s-maxage=120, stale-while-revalidate=600\`
  → Trình duyệt luôn xác thực lại với CDN (\`max-age=0\`), còn CDN lưu đệm 2 phút (\`s-maxage=120\`) và trả nhanh bản cũ trong lúc làm mới ngầm. Khi chủ shop đổi giá, backend gọi API **Purge đúng 1 URL đó** trên CDN để cập nhật tức thì toàn quốc.
- **3) \`/api/v1/wallet\`:**
  \`Cache-Control: private, no-store\`
  → Cấm tuyệt đối CDN và trình duyệt lưu đệm dữ liệu tài chính nhạy cảm, phòng chống rò rỉ dữ liệu cá nhân (Web Cache Deception).
- **Chống phân mảnh Cache Key & Stampede:**
  Cấu hình **Cache Key Normalization** bỏ qua toàn bộ tham số marketing (\`fbclid\`, \`gclid\`, \`utm_*\`) khi tạo khóa cache và bật **Origin Shield (Tiered Cache)** để gom Cache MISS.
- **Bảo vệ Origin chống Bypass DDoS:**
  Chặn toàn bộ cổng \`80/443\` từ \`0.0.0.0/0\` trên Firewall Origin, chỉ whitelist dải IP chính thức của CDN kèm mTLS (hoặc dùng Cloudflare Tunnel), đồng thời tách dịch vụ gửi email (MX/SMTP) sang bên thứ 3 để không làm lộ IP thật của Origin.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao dùng CDN vẫn tăng tốc được cả các API động KHÔNG THỂ CACHE (như `POST /api/orders` tạo đơn hàng mới)?',
      expectedPoints: 'Nhờ 2 yếu tố kỹ thuật: (1) **Edge TLS Termination** — quá trình bắt tay TCP + TLS 1.3 diễn ra ngay tại trạm Edge cách khách ~8 ms thay vì 2 RTT × 220 ms = 440 ms về tận Origin; (2) **Persistent Connection & Optimized Backbone** — Edge giữ sẵn kết nối TCP/HTTP2 đã mở tới Origin và định tuyến trên đường trục riêng tối ưu độ trễ, giảm mất gói.',
    },
    {
      role: 'Security Lead',
      question: 'Nếu một lập trình viên đặt dịch vụ gửi email (SMTP/MX) chạy trên cùng địa chỉ IP với máy chủ Web Origin đã bật Cloudflare, điều gì sẽ xảy ra với lá chắn chống DDoS?',
      expectedPoints: 'Bất kỳ ai nhận được 1 email tự động từ hệ thống chỉ cần mở "View Original" xem header `Received:` hoặc tra bản ghi DNS `MX`/`SPF` là biết ngay IP thật của máy chủ Origin → kẻ tấn công bắn DDoS trực tiếp vào IP đó, vô hiệu hóa hoàn toàn Cloudflare! Bắt buộc tách gửi email sang dịch vụ thứ 3 (SES/SendGrid) hoặc IP hoàn toàn độc lập và khóa Firewall Origin.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Bạn vừa cấu hình Cloudflare cho báo điện tử nhưng khi một bài viết lên trang nhất, Origin Server vẫn đột ngột tăng tải gấp 10 lần đúng mỗi 60 giây một nhịp đều đặn. Chẩn đoán ngay nguyên nhân và 2 biện pháp xử lý?',
      expectedPoints: 'Đó là triệu chứng điển hình của **Cache Stampede** khi `s-maxage=60` đồng loạt hết hạn ở hàng trăm trạm Edge cùng lúc, đẩy hàng trăm/nghìn request MISS về Origin đúng mỗi phút 1 lần. Biện pháp xử lý: (1) Bật **Origin Shield (Tiered Cache)** + **Request Coalescing** để gom hàng trăm MISS thành 1 lần gọi về Origin; (2) Bổ sung **`stale-while-revalidate`** để CDN trả bản cũ ngay và tự làm mới êm ái ở chế độ nền.',
    },
  ],
};

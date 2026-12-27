import type { Lesson } from '../../types';

export const m2_07_http_versions: Lesson = {
  slug: 'm2-07-http-versions',
  module: 2,
  order: 7,
  code: '2.7',
  title: 'HTTP/1.1 → HTTP/2 → HTTP/3 (QUIC)',
  subtitle:
    'Cuộc tiến hóa 30 năm tăng tốc Internet: từ xếp hàng nối đuôi trên TCP, ghép kênh song song Multiplexing của HTTP/2 đến bứt phá trên UDP với QUIC và Connection Migration.',
  minutes: 20,
  level: 'advanced',
  simulator: 'tls-handshake',
  practicalGoal: {
    goal: 'Hiểu sâu nút thắt hiệu năng của từng thế hệ HTTP (1.1, 2, 3) để tối ưu tốc độ tải trang web/API trên mạng di động 4G/5G và loại bỏ những mẹo tối ưu lỗi thời gây phản tác dụng.',
    applications: [
      {
        situation: 'Tối ưu tốc độ tải trang thương mại điện tử (nhiều ảnh, CSS, JS, API nhỏ) trên điện thoại 4G',
        howYouUseIt:
          'Bật HTTP/2 và HTTP/3 (QUIC) ở CDN/Nginx, gỡ bỏ Domain Sharding cũ để giảm hàng trăm mili-giây bắt tay TCP/TLS và xóa TCP Head-of-Line Blocking.',
      },
      {
        situation: 'Kiểm tra hệ thống CDN/Reverse Proxy (Cloudflare, Nginx, AWS CloudFront) sau khi deploy',
        howYouUseIt:
          'Bật cột `Protocol` trong Chrome DevTools và chạy `curl.exe -v` để xác nhận ALPN thương lượng đúng `h2`, kiểm tra header `alt-svc` quảng bá `h3` và cơ chế fallback an toàn.',
      },
      {
        situation: 'Chẩn đoán lỗi người dùng trong mạng công ty phản ánh web chập chờn khi bật HTTP/3',
        howYouUseIt:
          'Nhận diện tường lửa doanh nghiệp chặn cổng `UDP/443`, kiểm tra trình duyệt tự lùi mượt về `h2` (TCP/443) và tối ưu chứng chỉ/cấu hình proxy phía sau.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'DevOps / SRE', 'Performance Engineer'],
  },
  outcomes: [
    'Giải thích được nguyên nhân xếp hàng nối đuôi (HTTP HOL Blocking) và giới hạn 6 kết nối song song của HTTP/1.1',
    'Hiểu cách HTTP/2 dùng Binary Framing, Multiplexing và nén Header (HPACK) để chạy hàng chục yêu cầu song song trên 1 kết nối TCP',
    'Phân tích được điểm yếu TCP Head-of-Line Blocking của HTTP/2 trên mạng mất gói và cách HTTP/3 (QUIC trên UDP) triệt tiêu hoàn toàn',
    'Giải thích được cơ chế Connection Migration (đổi Wi-Fi ↔ 4G không rớt kết nối), ALPN, header Alt-Svc và tự kiểm tra `h2`/`h3` bằng DevTools và `curl.exe`',
  ],
  nodes: [
    { id: 'mobile', kind: 'phone', label: 'Điện thoại', sublabel: 'Wi-Fi ↔ 4G', x: 140, y: 235 },
    { id: 'pipe', kind: 'router', label: 'Kênh TCP', sublabel: 'h1.1 & h2 (1 TCP)', x: 500, y: 120 },
    { id: 'quic', kind: 'router', label: 'Kênh QUIC (UDP)', sublabel: 'h3 · Đa luồng độc lập', x: 500, y: 350 },
    { id: 'edge', kind: 'cdn', label: 'CDN / Server', sublabel: 'h1 · h2 · h3', x: 855, y: 235 },
  ],
  edges: [
    { from: 'mobile', to: 'pipe', label: 'TCP/443' },
    { from: 'pipe', to: 'edge', label: 'HTTP/1.1 & HTTP/2' },
    { from: 'mobile', to: 'quic', label: 'UDP/443' },
    { from: 'quic', to: 'edge', label: 'HTTP/3 (QUIC)' },
  ],
  steps: [
    {
      title: 'HTTP/1.1 (1997): Tái sử dụng kết nối Keep-Alive, nhưng vẫn phải xếp hàng!',
      shortTitle: '1. HTTP/1.1',
      phase: 'problem',
      body: 'Trước HTTP/1.1, mỗi tấm ảnh đều phải mở rồi đóng 1 kết nối TCP mới. `HTTP/1.1` cải tiến bằng `Keep-Alive` (giữ kết nối TCP sống để dùng lại), nhưng lại vướng luật cứng: trên 1 kết nối TCP, Request #2 phải **chờ Request #1 nhận xong phản hồi hoàn toàn** mới được gửi. Nếu file #1 chậm 2 giây, toàn bộ hàng phía sau đứng im — đó là **HTTP Head-of-Line (HOL) Blocking**!',
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['pipe'],
      packets: [
        { from: 'mobile', to: 'pipe', type: 'request', label: 'Req #1: app.js (chặn cả hàng...)' },
        { from: 'edge', to: 'mobile', type: 'response', label: 'Xong #1 mới tới lượt #2!' },
      ],
      metrics: { 'Định dạng': 'Văn bản (Text)', 'Nút thắt': 'HTTP HOL Blocking' },
    },
    {
      title: 'Cách lách luật cũ: Mở 6 kết nối TCP song song — vừa tốn kém vừa dễ tắc!',
      shortTitle: '2. 6 kết nối',
      phase: 'problem',
      body: 'Để tải nhiều file cùng lúc trên `HTTP/1.1`, trình duyệt đành mở **tối đa 6 kết nối TCP song song** tới cùng 1 tên miền. Nhưng một trang web hiện đại như Shopee có tới 60–100 tài nguyên (ảnh, CSS, JS, font, API)! Thế là 54 file còn lại vẫn phải xếp hàng chờ 6 làn đó rảnh, chưa kể tốn gấp 6 lần công bắt tay TCP + TLS!',
      callouts: [
        {
          kind: 'myth',
          title: 'Mẹo "Domain Sharding" thời xưa giờ đã lỗi thời',
          text: 'Xưa kia dev phải tách ảnh ra `img1.shop.vn`, `img2.shop.vn`, `img3.shop.vn` để lừa trình duyệt mở 18 kết nối TCP. Sang HTTP/2 & HTTP/3, mẹo này lại gây chậm hơn!',
        },
      ],
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['mobile', 'pipe'],
      packets: [
        { from: 'mobile', to: 'pipe', type: 'syn', label: 'Mở 6 TCP + 6 TLS cùng lúc!' },
        { from: 'pipe', to: 'edge', type: 'error', label: '54 file khác vẫn kẹt hàng đợi!' },
      ],
      metrics: { 'Giới hạn HTTP/1.1': '6 TCP / domain', 'Chi phí bắt tay': '×6 lần' },
    },
    {
      title: 'Lãng phí thầm lặng của HTTP/1.1: Gửi lặp lại y nguyên Headers văn bản!',
      shortTitle: '3. Header lặp',
      phase: 'problem',
      body: '`HTTP/1.1` truyền Headers dưới dạng chữ thuần và không nén. Mỗi lần tải 1 tấm ảnh nhỏ 2 KB, trình duyệt lại phải gửi lặp đi lặp lại nguyên bộ `User-Agent`, `Accept`, `Referer` và hàng đống `Cookie` nặng tới 1–3 KB! Tải 80 file trên 1 trang đồng nghĩa lãng phí hàng trăm KB băng thông upload chỉ để lặp lại thông tin cũ.',
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['mobile'],
      packets: [
        { from: 'mobile', to: 'edge', type: 'request', label: 'Cookie + User-Agent (1.5 KB lặp ×80 lần!)' },
      ],
      metrics: { 'Nén Header': 'Không có ✕', 'Dữ liệu thừa': '~100+ KB / trang' },
    },
    {
      title: 'HTTP/2 (2015): Đổi sang Khung Nhị Phân (Binary Frames) + Multiplexing!',
      shortTitle: '4. HTTP/2',
      phase: 'setup',
      body: '`HTTP/2` giải quyết triệt để vấn đề xếp hàng tầng HTTP bằng **Binary Framing** và **Multiplexing (Ghép kênh)**: mọi yêu cầu và phản hồi được cắt thành các mảnh nhị phân nhỏ có gắn nhãn luồng (`Stream 1`, `Stream 3`, `Stream 5`...). Nhờ vậy, 50 file CSS, JS, ảnh, JSON có thể **chạy song song xen kẽ nhau trên duy nhất 1 kết nối TCP** mà không ai phải đợi ai!',
      callouts: [
        {
          kind: 'key',
          title: 'HTTP/2 không đổi ngữ nghĩa HTTP',
          text: 'Vẫn là `GET`, `POST`, `200 OK`, `Headers` và `Body` như cũ! Bạn không cần viết lại code API hay React — chỉ cần bật `http2` ở Nginx hoặc CDN.',
        },
      ],
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['pipe', 'edge'],
      packets: [
        { from: 'mobile', to: 'pipe', type: 'request', label: 'Stream #1 + #3 + #5 xen kẽ trên 1 TCP!' },
        { from: 'edge', to: 'mobile', type: 'response', label: 'Frame #3, #1, #5 về đồng thời ⚡' },
      ],
      metrics: { 'Số kết nối TCP': 'Chỉ 1 / domain', 'HTTP HOL Blocking': 'Đã xóa ✓' },
    },
    {
      title: 'HTTP/2 còn nén Headers cực gọn bằng HPACK (Giảm tới 85% dung lượng Header)',
      shortTitle: '5. Nén HPACK',
      phase: 'solution',
      body: 'Cả trình duyệt lẫn server `HTTP/2` cùng duy trì một **bảng từ điển động (`HPACK`)** ghi nhớ các Header đã từng gửi. Ở request #1 gửi đầy đủ `User-Agent` và `Cookie`; từ request #2 đến #80, trình duyệt chỉ gửi đúng 1 con số chỉ mục (ví dụ `#62`) thay cho cả chuỗi dài hàng trăm byte!',
      callouts: [
        {
          kind: 'good',
          title: 'Tiết kiệm băng thông upload trên di động',
          text: 'Mạng 4G ở Việt Nam thường có tốc độ upload yếu hơn download rất nhiều — nén Header HPACK giúp các yêu cầu nối tiếp bay đi gần như tức thì.',
        },
      ],
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['mobile', 'edge'],
      packets: [
        { from: 'mobile', to: 'edge', type: 'request', label: 'HPACK: Chỉ gửi mã #62 thay vì 1.5 KB!' },
        { from: 'edge', to: 'mobile', type: 'response', label: 'Giải nén khớp 100% ✓' },
      ],
      metrics: { 'Nén Header': 'HPACK (giảm ~85%)', 'Mã hóa': 'Chạy qua HTTPS (ALPN: h2)' },
    },
    {
      title: 'Nhưng HTTP/2 có 1 tử huyệt ẩn: Rớt 1 gói TCP → Cả 50 luồng cùng đứng hình!',
      shortTitle: '6. Bẫy TCP HOL',
      phase: 'problem',
      body: 'Dù HTTP/2 đã xóa xếp hàng ở tầng ứng dụng, cả 50 luồng vẫn chạy chung bên trong **duy nhất 1 kết nối TCP**. Theo thiết kế năm 1981 của TCP, nếu mạng 4G trong thang máy làm rớt **chỉ 1 gói tin** của `Stream #1`, tầng TCP bên dưới bắt buộc giữ lại toàn bộ các gói đến sau của `Stream #2..#50` trong bộ đệm để chờ gói bị mất gửi lại! Ở mạng mất gói > 2%, HTTP/2 đôi khi còn chậm hơn cả HTTP/1.1!',
      callouts: [
        {
          kind: 'changed',
          title: 'Đây gọi là TCP Head-of-Line Blocking',
          text: 'Tầng TCP không hề biết bên trong có 50 Stream HTTP/2 độc lập — nó chỉ thấy một dòng byte liên tục nên mất 1 mắt xích là dừng toàn bộ đoàn tàu!',
        },
      ],
      visibleNodes: ['mobile', 'pipe', 'edge'],
      highlight: ['pipe'],
      packets: [
        { from: 'edge', to: 'pipe', type: 'lost', label: 'Mất 1 gói TCP của Stream #1!' },
        { from: 'pipe', to: 'mobile', type: 'error', label: 'TCP chặn luôn cả Stream #2..#50!' },
      ],
      metrics: { 'Nút thắt mới': 'TCP HOL Blocking', 'Rất rõ khi': 'Mạng 4G yếu / mất gói > 2%' },
    },
    {
      title: 'HTTP/3 (2022): Chuyển sang QUIC trên nền UDP — tách luồng độc lập 100%!',
      shortTitle: '7. HTTP/3 QUIC',
      phase: 'solution',
      body: 'Không thể sửa lõi TCP trên hàng tỷ router cũ khắp thế giới, các kỹ sư đã thiết kế giao thức **`QUIC`** chạy ngay trên **`UDP/443`** rồi đặt **`HTTP/3`** lên trên! `QUIC` tự cài sẵn cơ chế truyền tin cậy, kiểm soát tắc nghẽn và **gộp luôn `TLS 1.3`** vào trong (bắt tay chỉ còn **1 RTT tổng cộng** thay vì 1 TCP + 1 TLS!). Quan trọng nhất: các luồng độc lập hoàn toàn — `Stream #1` rớt gói thì `Stream #2, #3` vẫn giao ngay cho trình duyệt!',
      callouts: [
        {
          kind: 'good',
          title: 'HTTP/3 dùng UDP nhưng vẫn đảm bảo 100% không mất byte!',
          text: 'UDP chỉ là vỏ bọc vận chuyển; chính lớp QUIC xây phía trên UDP đảm nhận việc gửi lại gói mất riêng lẻ cho từng Stream!',
        },
      ],
      visibleNodes: ['mobile', 'quic', 'edge'],
      highlight: ['quic', 'edge'],
      packets: [
        { from: 'edge', to: 'quic', type: 'lost', label: 'Stream #1 mất gói (chỉ #1 gửi lại)' },
        { from: 'quic', to: 'mobile', type: 'response', label: 'Stream #2, #3 về mượt không bị chặn ✓' },
      ],
      metrics: { 'Giao vận': 'QUIC trên UDP/443', 'Bắt tay tổng': '1 RTT (hoặc 0-RTT!)' },
    },
    {
      title: 'Siêu năng lực di động của QUIC: Connection Migration (Đổi Wi-Fi → 4G không đứt!)',
      shortTitle: '8. Wi-Fi → 4G',
      phase: 'solution',
      body: 'TCP định danh kết nối bằng bộ 4 `(IP nguồn, Port nguồn, IP đích, Port đích)`. Khi bạn đi từ trong nhà ra ngoài đường và điện thoại đổi từ Wi-Fi sang 4G (IP thay đổi), kết nối TCP lập tức chết ngắt — phải bắt tay lại từ đầu! Trái lại, `QUIC` gắn một mã **`Connection ID` (64-bit)** độc lập với địa chỉ IP: dù điện thoại đổi mạng, server vẫn nhận ra ngay phiên cũ và bơm tiếp khung hình YouTube mượt mà!',
      visibleNodes: ['mobile', 'quic', 'edge'],
      highlight: ['mobile', 'quic'],
      packets: [
        { from: 'mobile', to: 'quic', type: 'event', label: 'Đổi Wi-Fi → 4G (Giữ nguyên ConnID!)' },
        { from: 'quic', to: 'edge', type: 'request', label: 'Server nhận đúng ConnID → tiếp tục ngay ✓' },
      ],
      metrics: { 'Định danh QUIC': 'Connection ID', 'Rớt khi đổi mạng': '0 giây ✓' },
    },
    {
      title: 'Tóm tắt 2.7: Tự động nâng cấp & Fallback mượt từ h3 về h2',
      shortTitle: '9. Tóm tắt 2.7',
      phase: 'recap',
      body: 'Hôm nay các ông lớn (Google, YouTube, Cloudflare, Facebook, TikTok) đều bật đồng thời `h2` và `h3`. Ở lần kết nối đầu, server gửi kèm header `Alt-Svc: h3=":443"` báo trình duyệt rằng mình có hỗ trợ `HTTP/3`. Nếu mạng công ty chặn `UDP/443`, trình duyệt tự động lùi mượt về `HTTP/2` trên `TCP/443` mà người dùng không hề thấy lỗi!',
      callouts: [
        {
          kind: 'key',
          title: 'Tóm tắt lộ trình 30 năm HTTP',
          text: 'HTTP/1.1 (Text, 6 TCP, xếp hàng) → HTTP/2 (Binary, Multiplexing 1 TCP, HPACK, còn TCP HOL) → HTTP/3 (QUIC/UDP, xóa sạch HOL, 1-RTT gộp TLS 1.3, Connection Migration)!',
        },
      ],
      visibleNodes: ['mobile', 'pipe', 'quic', 'edge'],
      highlight: ['edge'],
      packets: [
        { from: 'edge', to: 'mobile', type: 'event', label: 'Alt-Svc: h3=":443" (Chặn UDP → tự lùi h2)' },
      ],
      metrics: { 'Xem ở đâu?': 'DevTools → cột Protocol (h2, h3)' },
    },
  ],
  theory: {
    intro:
      'Điều kỳ diệu trong lịch sử web là **ngữ nghĩa ứng dụng của HTTP** (Methods `GET/POST`, Status Codes `200/404`, Headers, URL) gần như bất biến suốt 30 năm. Cuộc cách mạng từ `HTTP/1.1` → `HTTP/2` → `HTTP/3` diễn ra ở **lớp đóng gói khung dữ liệu và giao thức vận chuyển bên dưới**, giúp web ngày càng nhanh hơn hàng lần mà lập trình viên không phải viết lại code nghiệp vụ.',
    beginnerAnalogy: {
      headline: '3 thế hệ HTTP giống như 3 đời hệ thống vận tải cao tốc!',
      story:
        '- **HTTP/1.1 (6 làn trạm thu phí thủ công):** Trên mỗi làn, xe sau bắt buộc đợi xe trước xuất trình giấy tờ giấy (`Text Headers`) và trả tiền xong mới được chạy tiếp. Nếu 1 xe tải nặng đứng lâu ở làn số 1, cả hàng xe phía sau tắc cứng (`HTTP HOL Blocking`). Muốn nhanh hơn chỉ còn cách mở 6 làn song song rất tốn đất.\n- **HTTP/2 (1 đoàn tàu hỏa siêu tốc chở chung 50 toa — `Multiplexing`):** Hàng hóa của 50 khách được đóng thành từng kiện nhỏ đánh số (`Binary Frames`), chất xen kẽ lên **duy nhất 1 đoàn tàu chạy vèo vèo**, giấy tờ trùng lặp được mã hóa số tắt siêu gọn (`HPACK`). **Nhưng** nếu toa số 1 bị trật đường ray (`rớt 1 gói TCP`), cả đoàn tàu 50 toa phải phanh gấp đứng chờ toa 1 sửa xong (`TCP HOL Blocking`)!\n- **HTTP/3 / QUIC (50 chiếc xe máy cao tốc độc lập có gắn thẻ ePass riêng):** Mỗi luồng dữ liệu là 1 chiếc xe máy tự chạy độc lập trên đại lộ `UDP/443`. Xe #1 thủng lốp thì 49 xe kia vẫn phóng thẳng tới đích không chậm 1 giây! Hơn nữa, mỗi xe mang **biển định danh riêng (`Connection ID`)** nên đang đi từ làn Wi-Fi rẽ sang làn 4G vẫn không cần quay lại cổng mua vé lại từ đầu!',
      mapping: [
        {
          realLife: '6 làn thu phí thủ công, xe trước chậm thì xe sau đứng chờ',
          techConcept: '`HTTP/1.1` (Keep-Alive + 6 kết nối TCP)',
          meaning: 'Dễ đọc dạng text, nhưng bị HTTP Head-of-Line Blocking và lãng phí Headers lặp lại.',
        },
        {
          realLife: '50 toa hàng đi xen kẽ trên 1 đoàn tàu siêu tốc duy nhất',
          techConcept: '`HTTP/2` (`Binary Framing` + `Multiplexing`)',
          meaning: 'Tải song song hàng chục tài nguyên trên đúng 1 kết nối TCP, xóa bỏ HTTP HOL Blocking.',
        },
        {
          realLife: 'Bảng viết tắt số hiệu giấy tờ để không đọc lại từ đầu',
          techConcept: 'Nén Header `HPACK` (HTTP/2) & `QPACK` (HTTP/3)',
          meaning: 'Giảm 70–85% dung lượng Headers (Cookie, User-Agent) gửi lặp qua mạng.',
        },
        {
          realLife: 'Toa số 1 trật ray làm cả 50 toa tàu phải phanh gấp',
          techConcept: '`TCP Head-of-Line Blocking`',
          meaning: 'Tử huyệt của HTTP/2 trên mạng 4G mất gói vì mọi Stream chia sẻ chung 1 luồng byte TCP.',
        },
        {
          realLife: '50 xe máy chạy độc lập mang biển định danh bất biến khi đổi làn',
          techConcept: '`HTTP/3` (`QUIC` trên UDP + `Connection Migration`)',
          meaning: 'Xóa sạch TCP HOL Blocking, gộp bắt tay còn 1 RTT và đổi Wi-Fi ↔ 4G không đứt kết nối.',
        },
      ],
    },
    sections: [
      {
        heading: '1. HTTP/1.1 (1997): Di sản vĩ đại và 3 nút thắt khiến web hiện đại chậm chạp',
        paragraphs: [
          'Ra đời năm 1997 khi một trang web trung bình chỉ gồm 1 file HTML và 2 tấm ảnh nhỏ, `HTTP/1.1` (RFC 9112) được thiết kế cực kỳ đơn giản bằng văn bản thuần dễ đọc. Dù đã bổ sung `Connection: keep-alive` để tái sử dụng kết nối TCP, kiến trúc tuần tự của nó bộc lộ 3 giới hạn lớn khi web hiện đại tải trung bình 60–100 tài nguyên mỗi trang:',
        ],
        bullets: [
          '**HTTP Head-of-Line Blocking:** Trên một kết nối TCP, yêu cầu sau phải chờ phản hồi của yêu cầu trước về xong mới đi tiếp. Tính năng `HTTP Pipelining` từng được thử nghiệm để gửi liên tiếp nhiều request nhưng thất bại thảm hại do các proxy cũ làm hỏng thứ tự phản hồi.',
          '**Giới hạn 6 kết nối song song mỗi domain:** Trình duyệt mở tới 6 kết nối TCP đồng thời để tải song song, gây lãng phí RAM trên server và tốn 6 lần bắt tay TCP + TLS (mỗi kết nối lại phải tự khởi động chậm `TCP Slow Start` từ đầu!).',
          '**Header văn bản phình to không nén:** Mỗi request kèm theo bộ `Cookie`, `User-Agent`, `Accept-Language` lặp đi lặp lại nguyên văn hàng chục lần.',
        ],
      },
      {
        heading: '2. HTTP/2 (2015): Binary Framing, Multiplexing và Nén Header HPACK',
        paragraphs: [
          'Khởi nguồn từ giao thức SPDY của Google và chuẩn hóa thành **RFC 9113**, `HTTP/2` thay đổi hoàn toàn cách truyền dữ liệu trên dây mạng bằng cách chèn một **tầng khung nhị phân (Binary Framing Layer)** ngay dưới ngữ nghĩa HTTP.',
          'Mỗi cặp Request/Response được gán một mã luồng (`Stream ID` lẻ cho client: 1, 3, 5...) và chia thành các mảnh khung nhỏ (`HEADERS Frame`, `DATA Frame`). Các mảnh thuộc nhiều luồng khác nhau được truyền **xen kẽ song song** trên duy nhất 1 kết nối TCP, sau đó đầu nhận lắp ráp lại theo đúng `Stream ID`:',
        ],
        code: {
          language: 'text',
          caption: 'Minh họa Multiplexing trên 1 kết nối TCP duy nhất của HTTP/2 (3 file tải song song không chờ nhau)',
          content: `HTTP/1.1 (1 kết nối TCP — Xếp hàng nối đuôi):
[=== Stream 1: app.js (chậm 500ms) ===][== Stream 2: style.css ==][= Stream 3: logo.png =]
                                       ^ Phải đợi app.js xong hoàn toàn!

HTTP/2 (1 kết nối TCP — Binary Frames chạy xen kẽ Multiplexing):
[S1:HDR][S3:HDR][S5:HDR][S5:DATA logo xong!][S3:DATA css][S1:DATA js 1/2][S3:DATA css xong!][S1:DATA js 2/2]
                               ^ Ảnh logo nhỏ về đích trước dù gửi sau!`,
        },
      },
      {
        heading: '3. Tử huyệt của HTTP/2: TCP Head-of-Line Blocking trên mạng di động',
        paragraphs: [
          'Nếu HTTP/2 chạy trên cáp quang ổn định (tỷ lệ mất gói 0%), nó nhanh hơn HTTP/1.1 rất rõ rệt. Nhưng khi người dùng đi tàu xe, vào thang máy hoặc dùng 4G sóng yếu (mất gói 2%–5%), một hiệu ứng ngược đáng kinh ngạc xảy ra: **HTTP/2 đôi khi chậm hơn cả HTTP/1.1!**',
          'Nguyên nhân nằm ở tầng giao vận: `TCP` đảm bảo thứ tự giao byte nghiêm ngặt theo số thứ tự (`Sequence Number`). Vì toàn bộ 50 Stream HTTP/2 nằm chung 1 kết nối TCP, chỉ cần 1 gói tin chứa mảnh của `Stream 1` bị rớt, kernel TCP ở máy nhận sẽ **giữ chặt toàn bộ gói tin của `Stream 2..50` đã tới đích an toàn** trong buffer, không chịu trao cho trình duyệt cho tới khi gói bị mất của `Stream 1` được gửi lại thành công (tốn thêm ít nhất 1 RTT). Trong khi đó, HTTP/1.1 có 6 kết nối TCP riêng nên rớt gói ở kết nối #1 thì 5 kết nối kia vẫn chạy tiếp!',
        ],
      },
      {
        heading: '4. HTTP/3 & QUIC (2022): Cuộc cách mạng trên UDP/443 và Connection Migration',
        paragraphs: [
          'Để chữa dứt điểm bệnh của TCP, lý tưởng nhất là sửa giao thức TCP. Nhưng TCP nằm chết cứng bên trong hệ điều hành và hàng tỷ thiết bị router/NAT/firewall trên toàn cầu (gọi là hiện tượng *Protocol Ossification*) — thay đổi TCP mất hàng chục năm. Vì vậy IETF chuẩn hóa **QUIC (RFC 9000)** chạy ngay trong không gian người dùng (user-space) phía trên **UDP cổng 443**, và xây **HTTP/3 (RFC 9114)** lên trên QUIC:',
        ],
        table: {
          headers: ['Đặc điểm', 'HTTP/1.1', 'HTTP/2 (h2)', 'HTTP/3 (h3)'],
          rows: [
            ['Giao vận bên dưới', 'TCP', 'TCP', '**QUIC (xây trên UDP/443)**'],
            ['Định dạng trên dây', 'Văn bản (Text)', 'Nhị phân (Binary Frames)', 'Nhị phân (Binary Frames)'],
            ['Ghép kênh song song', 'Không (mở 6 kết nối TCP)', 'Có (Multiplexing trên 1 TCP)', '**Có (các Stream độc lập hoàn toàn)**'],
            ['Nén Header', 'Không', 'HPACK', '**QPACK** (không bị HOL giữa các luồng)'],
            ['Chi phí bắt tay (HTTPS)', '1 TCP + 1 TLS 1.3 = 2 RTT', '1 TCP + 1 TLS 1.3 = 2 RTT', '**1 RTT tổng cộng** (gộp QUIC + TLS 1.3; hỗ trợ 0-RTT)'],
            ['HTTP HOL Blocking', 'Có (nghiêm trọng)', 'Đã loại bỏ ✓', 'Đã loại bỏ ✓'],
            ['TCP HOL Blocking', 'Ảnh hưởng 1/6 kết nối', 'Vẫn còn ở tầng TCP (tắc cả 50 luồng)', '**Đã loại bỏ hoàn toàn ✓**'],
            ['Đổi Wi-Fi ↔ 4G', 'Đứt kết nối (đổi IP)', 'Đứt kết nối (đổi IP)', '**Giữ nguyên phiên (Connection Migration ✓)**'],
            ['Mã hóa TLS bắt buộc', 'Không (chạy được HTTP trần)', 'Thực tế bắt buộc trên trình duyệt', '**Bắt buộc tích hợp sẵn TLS 1.3**'],
          ],
        },
      },
      {
        heading: '5. Làm sao trình duyệt chọn đúng h1, h2 hay h3 mà không làm lỗi người dùng?',
        paragraphs: [
          'Người dùng không bao giờ phải tự gõ `http3://` trên thanh địa chỉ — toàn bộ vẫn là `https://`. Trình duyệt và server thương lượng phiên bản cực kỳ mượt mà qua 2 cơ chế chuẩn:',
        ],
        bullets: [
          '**Chọn HTTP/2 qua ALPN (Application-Layer Protocol Negotiation):** Ngay trong gói `ClientHello` của bắt tay TLS 1.3 (không tốn thêm RTT nào!), trình duyệt gửi danh sách `ALPN: h2, http/1.1`. Server chọn `h2` trong `ServerHello` và cả hai lập tức nói chuyện bằng HTTP/2.',
          '**Nâng cấp lên HTTP/3 qua Header `Alt-Svc` hoặc bản ghi DNS `HTTPS`:** Ở lần kết nối đầu tiên bằng HTTP/2, server trả kèm header `Alt-Svc: h3=":443"; ma=86400`. Trình duyệt ghi nhớ rằng domain này có hỗ trợ `HTTP/3` trên `UDP/443` trong 24 giờ, nên từ lượt sau (hoặc ngay lập tức nhờ bản ghi DNS `HTTPS/SVCB`) nó sẽ đua kết nối QUIC — nếu mạng chặn UDP, nó lùi mượt về `h2` trong tích tắc!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Mạng doanh nghiệp / Trường học chặn cổng UDP/443 làm HTTP/3 không chạy được',
        scenario:
          'Nhiều tường lửa công ty cũ chỉ mở cổng `TCP/443` cho web HTTPS và chặn sạch toàn bộ lưu lượng `UDP/443` ra ngoài Internet (vì sợ VPN hoặc lưu lượng lạ).',
        impact:
          'Nếu cấu hình website chỉ chạy duy nhất HTTP/3, toàn bộ nhân viên văn phòng sau tường lửa đó sẽ không thể mở được trang web!',
        mitigation:
          'Luôn bật song song `HTTP/2 (TCP/443)` và `HTTP/3 (UDP/443)`. Trình duyệt hiện đại tự động chạy cơ chế Happy Eyeballs / Fallback: nếu gói QUIC UDP không nhận phản hồi sau vài chục mili-giây, trình duyệt lập tức chuyển sang HTTP/2 mà người dùng hoàn toàn không cảm thấy gián đoạn.',
      },
      {
        title: 'Áp dụng mẹo tối ưu thời HTTP/1.1 (Domain Sharding, gộp 1 file CSS/JS khổng lồ) lên HTTP/2 & HTTP/3',
        scenario:
          'Đội dev giữ thói quen cũ chia ảnh ra 4 tên miền `img1..img4.shop.vn` (Domain Sharding) hoặc gom toàn bộ 3 MB JavaScript thành 1 file `bundle.js` duy nhất.',
        impact:
          'Trên HTTP/2 & HTTP/3, tách nhiều tên miền **phản tác dụng** vì bắt trình duyệt tốn thêm 4 lần phân giải DNS + TCP/QUIC + TLS và làm loãng hiệu quả nén HPACK/QPACK. Còn gom 1 file khổng lồ khiến sửa 1 dòng code nhỏ phải tải lại cả 3 MB (phá cache).',
        mitigation:
          'Gộp tài nguyên tĩnh về 1 tên miền (hoặc tận dụng Connection Coalescing cùng chứng chỉ wildcard) và chia code thành các chunk vừa phải (Code Splitting) để tận dụng tối đa Multiplexing + Cache.',
      },
      {
        title: 'Tải CPU tăng nhẹ trên Server gốc khi bật HTTP/3 (QUIC)',
        scenario:
          'Một server VPS cấu hình nhỏ tự terminate lưu lượng HTTP/3 ở tốc độ hàng Gbps.',
        impact:
          'Vì TCP đã được tối ưu hóa hàng chục năm ngay trong nhân hệ điều hành và card mạng (NIC Offloading), còn QUIC chạy trên user-space và mã hóa từng gói UDP nên tốn CPU hơn TCP khoảng 1.5–2× nếu không tối ưu (GSO/GRO).',
        mitigation:
          'Trên thực tế production, nên để tầng **CDN / Edge Proxy** (Cloudflare, CloudFront, Fastly) hoặc Nginx/Caddy đã bật GSO xử lý HTTP/3 với người dùng cuối, còn kết nối nội bộ ngắn từ CDN về Origin chạy HTTP/2 hoặc HTTP/1.1 Keep-Alive là tối ưu nhất.',
      },
      {
        title: 'HTTP/2 Server Push đã bị Chrome khai tử — đừng mất công cấu hình!',
        scenario:
          'Đọc tài liệu cũ năm 2016 thấy ca ngợi tính năng `HTTP/2 Server Push` (server tự đẩy CSS/JS khi client chưa hỏi) nên cấu hình trên Nginx.',
        impact:
          'Server Push thường đẩy trùng những file trình duyệt đã có sẵn trong Cache gây lãng phí băng thông, nên **Chrome đã chính thức gỡ bỏ hỗ trợ HTTP/2 Server Push** từ bản Chrome 106 (năm 2022).',
        mitigation:
          'Thay thế bằng **`103 Early Hints`** kết hợp thẻ `<link rel="preload">` — cho phép trình duyệt chủ động quyết định tải trước tài nguyên quan trọng khi server còn đang xử lý backend!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Kiểm chứng website đã chạy HTTP/2 hoặc HTTP/3 thật hay chưa',
        junior: 'Cấu hình xong hoặc nghe nói CDN hỗ trợ là tin luôn, không mở kiểm tra thực tế.',
        senior:
          'Mở Chrome DevTools tab Network, bật cột **Protocol** kiểm tra thực tế giá trị `h3` / `h2`, kiểm tra header `alt-svc`, và xác nhận không bị lùi về `http/1.1` do proxy trung gian cấu hình thiếu.',
      },
      {
        topic: 'Thiết kế tối ưu tải tài nguyên Frontend',
        junior: 'Áp dụng máy móc mẹo cũ trên mạng như tách 4 subdomain ảnh (Domain Sharding) hoặc nhúng ảnh thành Base64 dài ngoằng vào CSS.',
        senior:
          'Hiểu rõ bối cảnh HTTP/2 & HTTP/3: giữ gọn domain để tái dùng 1 kết nối ghép kênh duy nhất, dùng Code Splitting hợp lý và tránh nhúng Base64 (làm phình CSS và không cache riêng được).',
      },
      {
        topic: 'Hiểu bản chất QUIC trên UDP',
        junior: 'Nghe nói HTTP/3 chạy trên UDP nên nghĩ "chắc nó truyền nhanh nhưng hay mất dữ liệu, chỉ dùng cho video thôi chứ không gọi API thanh toán được!".',
        senior:
          'Biết rõ **QUIC tự xây cơ chế truyền tin cậy 100% có ACK, gửi lại gói mất và kiểm soát tắc nghẽn ngay trên UDP** — nên API ngân hàng, JSON, thanh toán chạy trên HTTP/3 vẫn chính xác từng bit như TCP!',
      },
      {
        topic: 'Nâng cấp từ HTTP/1.1 lên HTTP/2 và HTTP/3',
        junior: 'Lo lắng phải sửa lại toàn bộ code React, Express/Spring Boot và đổi lại cấu trúc REST API.',
        senior:
          'Biết giao thức truyền tải hoàn toàn tách biệt với code ứng dụng: chỉ cần bật `http2` / `http3` ở tầng Edge CDN (Cloudflare) hoặc Reverse Proxy (Nginx/Caddy) trong 5 phút!',
      },
    ],
    myths: [
      {
        myth: 'HTTP/3 chạy trên UDP nên không đáng tin cậy, dễ bị mất dữ liệu JSON hay hỏng file tải về.',
        truth:
          'Hoàn toàn sai! UDP chỉ làm nhiệm vụ vận chuyển gói tin thô vượt qua các router cũ. Chính **QUIC** nằm bên trên UDP cài đặt đầy đủ cơ chế đánh số gói, xác nhận (ACK), gửi lại gói mất riêng từng luồng và mã hóa TLS 1.3 — đảm bảo chính xác 100% như TCP.',
      },
      {
        myth: 'Muốn nâng cấp website lên HTTP/2 hoặc HTTP/3 phải viết lại toàn bộ code Frontend và Backend.',
        truth:
          'Không cần sửa 1 dòng code nghiệp vụ nào! Chỉ cần bật cấu hình ở tầng Reverse Proxy / CDN (Nginx, Caddy, Cloudflare, AWS CloudFront, Vercel) là người dùng lập tức hưởng tốc độ `h2`/`h3`.',
      },
      {
        myth: 'HTTP/2 luôn luôn nhanh hơn HTTP/1.1 trong mọi điều kiện mạng.',
        truth:
          'Trên mạng di động có tỷ lệ mất gói cao (trên ~2%), vì tất cả các luồng chia sẻ chung 1 kết nối TCP nên hiện tượng **TCP Head-of-Line Blocking** có thể khiến HTTP/2 chậm hơn cả HTTP/1.1 — đó chính là lý do HTTP/3 (QUIC) ra đời!',
      },
      {
        myth: 'HTTP/2 có thể chạy mượt trên mọi trình duyệt với địa chỉ `http://` không mã hóa.',
        truth:
          'Dù chuẩn RFC có khái niệm `h2c` (HTTP/2 cleartext) dùng trong mạng nội bộ microservices (như gRPC), **tất cả trình duyệt lớn (Chrome, Firefox, Safari, Edge) đều CHỈ bật HTTP/2 và HTTP/3 qua `https://`**.',
      },
    ],
    references: [
      { label: 'RFC 9113 — HTTP/2 Specification', url: 'https://datatracker.ietf.org/doc/html/rfc9113' },
      { label: 'RFC 9114 — HTTP/3 Specification', url: 'https://datatracker.ietf.org/doc/html/rfc9114' },
      { label: 'RFC 9000 — QUIC: A UDP-Based Multiplexed and Secure Transport', url: 'https://datatracker.ietf.org/doc/html/rfc9000' },
      { label: 'Cloudflare Blog — HTTP/3: the past, the present, and the future', url: 'https://blog.cloudflare.com/http3-the-past-present-and-future/' },
    ],
  },
  realWorld: [
    {
      app: 'YouTube trên điện thoại di động',
      tag: 'QUIC Connection Migration',
      title: 'Bước từ trong nhà ra sân (đổi Wi-Fi sang 4G) mà video không hề đứng hình quay vòng',
      story:
        'YouTube phục vụ hơn 75% lưu lượng qua `HTTP/3 (QUIC)`. Trước đây khi chạy trên TCP, lúc bạn bước ra khỏi nhà khiến điện thoại chuyển từ Wi-Fi sang 4G Viettel/VNPT (đổi địa chỉ IP), kết nối TCP lập tức đứt khiến thanh phát đứng khựng vài giây để bắt tay lại. Nhờ `Connection ID` của QUIC, gói tin từ mạng 4G mới vẫn nối liền vào đúng phiên cũ trên máy chủ Google nên video chạy mượt mà gần như không cảm nhận được sự chuyển mạng!',
      takeaway: 'HTTP/3 được sinh ra cho kỷ nguyên di động — nơi người dùng liên tục di chuyển giữa Wi-Fi, 4G và 5G.',
    },
    {
      app: 'Meta (Facebook & Instagram) & Google',
      tag: 'Số liệu thực tế HTTP/3',
      title: 'Giảm hơn 15% thời gian rebuffering video và cải thiện tốc độ rõ rệt ở mạng di động mất gói',
      story:
        'Trong báo cáo kỹ thuật khi chuyển hơn 75% lưu lượng sang QUIC/HTTP/3, Meta ghi nhận thời gian trễ bắt tay giảm mạnh (nhờ 1-RTT & 0-RTT), tỷ lệ đứng hình video (rebuffer) giảm đáng kể, đặc biệt ở các thị trường nhiều người dùng 4G di động tại Đông Nam Á và Ấn Độ nơi tỷ lệ mất gói cao hơn cáp quang cố định. Google Search cũng ghi nhận mức cải thiện rõ rệt ở nhóm người dùng chậm nhất (p99 latency).',
      takeaway: 'Lợi ích lớn nhất của HTTP/3 tỏa sáng ở nhóm người dùng mạng yếu/xa server — chính là nhóm dễ thoát trang nhất!',
    },
    {
      app: 'Trang chủ Shopee / Lazada (hàng chục ảnh sản phẩm)',
      tag: 'Multiplexing thực chiến',
      title: 'Tải 80 ảnh sản phẩm song song trên 1 kết nối thay vì xếp hàng trên 6 làn TCP',
      story:
        'Một trang danh mục sản phẩm trên Shopee hiển thị hàng chục ảnh thumbnail, biểu tượng Flash Sale, API giá và mã giảm giá. Nhờ chạy qua CDN hỗ trợ `HTTP/2` và `HTTP/3`, trình duyệt chỉ cần mở 1 kết nối duy nhất tới máy chủ biên tại Việt Nam rồi tải song song tất cả ảnh xen kẽ nhau kèm nén Header, cắt giảm thời gian hiển thị hoàn chỉnh (LCP) từ vài giây xuống chỉ còn dưới 1 giây.',
      takeaway: 'Không cần tách nhiều subdomain ảnh phức tạp — cứ dồn qua CDN bật `h2` + `h3` là hiệu năng vượt trội.',
    },
  ],
  lab: {
    summary:
      'Dùng **TLS 1.3 Simulator** phía trên để ôn lại chi phí RTT khi bắt tay, sau đó bật cột `Protocol` trong Chrome DevTools và chạy `curl.exe -v` trên Windows PowerShell để tự tay kiểm chứng `h2`, `ALPN` và header `alt-svc` quảng bá `h3` trên các website lớn!',
    tools: ['TLS 1.3 Simulator', 'Chrome DevTools', 'Windows PowerShell', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Bật cột Protocol trong Chrome DevTools để soi h2 và h3',
        instruction:
          'Mở Chrome → nhấn `F12` chuyển sang tab **Network** → bấm **chuột phải vào thanh tiêu đề cột** (`Name`, `Status`, `Type`...) → tích chọn **Protocol**. Sau đó truy cập `https://youtube.com` hoặc `https://cloudflare.com` và quan sát cột Protocol!',
        expectedOutput: 'Các request tới youtube.com và cloudflare.com hiển thị giá trị h3 (HTTP/3) hoặc h2 (HTTP/2)!',
        tip: 'Nếu lần đầu tải trang thấy `h2` rồi bấm tải lại (F5) thấy chuyển sang `h3`, đó chính là cơ chế nâng cấp qua header `Alt-Svc` đang hoạt động!',
      },
      {
        title: 'Bước 2: Soi thương lượng ALPN chọn HTTP/2 bằng curl.exe -v',
        instruction:
          'Mở Windows PowerShell và chạy lệnh `curl.exe -v -I` tới `https://www.google.com` để xem trình duyệt/curl đề nghị `ALPN: offers h2,http/1.1` và server chấp nhận `h2` ngay trong lúc bắt tay TLS.',
        command: 'curl.exe -v -I https://www.google.com',
        expectedOutput: `* ALPN: offers h2,http/1.1
* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384
* ALPN: server accepted h2
* using HTTP/2
HTTP/2 200
content-type: text/html; charset=ISO-8859-1
alt-svc: h3=":443"; ma=2592000,h3-29=":443"; ma=2592000`,
        tip: 'Chú ý dòng cuối `alt-svc: h3=":443"; ma=2592000` — server Google đang thông báo hỗ trợ HTTP/3 trên cổng UDP 443 trong 30 ngày (2.592.000 giây)!',
      },
      {
        title: 'Bước 3: Ép curl.exe chạy HTTP/1.1 để so sánh định dạng và thời gian',
        instruction:
          'Dùng cờ `--http1.1` của `curl.exe` để so sánh trực tiếp phản hồi `HTTP/1.1 200 OK` (có chữ `OK`) khác với `HTTP/2 200` (HTTP/2 bỏ luôn dòng chữ Reason Phrase `OK` để tiết kiệm byte!).',
        command: 'curl.exe --http1.1 -s -I https://www.cloudflare.com',
        expectedOutput: `HTTP/1.1 200 OK
Date: Wed, 23 Dec 2026 08:00:00 GMT
Content-Type: text/html; charset=utf-8
Connection: keep-alive
alt-svc: h3=":443"; ma=86400`,
        tip: 'Trong HTTP/2 và HTTP/3, tên tất cả các header đều được chuẩn hóa viết **chữ thường hoàn toàn** (`content-type`, `alt-svc`) thay vì viết hoa chữ cái đầu như HTTP/1.1!',
      },
      {
        title: 'Bước 4: Đo chi tiết thời gian DNS, TCP, TLS và TTFB bằng curl.exe -w',
        instruction:
          'Chạy lệnh đo từng mốc thời gian kết nối để thấy rõ chi phí RTT trên mạng thực tế nhà bạn.',
        command: 'curl.exe -o NUL -s -w "HTTP: %{http_version} | DNS: %{time_namelookup}s | TCP: %{time_connect}s | TLS: %{time_appconnect}s | TTFB: %{time_starttransfer}s" https://cloudflare.com',
        expectedOutput: 'HTTP: 2 | DNS: 0.018s | TCP: 0.032s | TLS: 0.056s | TTFB: 0.078s',
        tip: 'Trên Windows dùng `-o NUL` (không phải `/dev/null` của Linux) để bỏ qua phần nội dung HTML tải về.',
      },
      {
        title: 'Bước 5: So sánh hành vi trên mạng chậm bằng Chrome DevTools Throttling',
        instruction:
          'Trong tab Network của Chrome DevTools, đổi tốc độ từ **No throttling** sang **Slow 4G**, tick **Disable cache** rồi mở một trang nhiều ảnh (như `https://vnexpress.net`). Quan sát biểu đồ **Waterfall**: các thanh tải ảnh chạy song song chồng lên nhau chính là nhờ Multiplexing của `h2`/`h3`!',
      },
    ],
    reflectionQuestions: [
      'Tại sao `HTTP/2` đã có Multiplexing trên 1 kết nối TCP nhưng vẫn bị chậm khi mạng 4G có tỷ lệ mất gói cao (> 2%)?',
      'Làm sao `HTTP/3` chạy trên `UDP` mà vẫn đảm bảo truyền file HTML/JSON/giao dịch ngân hàng chính xác 100% không mất byte nào?',
      'Vì sao kỹ thuật Domain Sharding (tách ảnh ra `img1..img4.domain.com`) từng giúp tăng tốc HTTP/1.1 nhưng lại gây phản tác dụng trên HTTP/2 và HTTP/3?',
      'Tại sao trong `curl.exe`, dòng phản hồi `HTTP/2 200` lại không có chữ `OK` và mọi tên header đều là chữ thường?',
    ],
  },
  quiz: [
    {
      id: 'm2-07-q1',
      kind: 'single',
      prompt: 'Tính năng đột phá nhất của `HTTP/2` cho phép tải song song hàng chục file trên duy nhất 1 kết nối TCP là gì?',
      options: [
        'Domain Sharding tách tài nguyên ra nhiều subdomain khác nhau',
        'Multiplexing ghép kênh bằng Binary Frames gắn Stream ID',
        'HTTP Pipelining gửi nối tiếp chuỗi văn bản không chờ phản hồi',
        'Connection Keep-Alive mở đồng thời sáu làn TCP song song',
      ],
      correctIndex: 1,
      explanation:
        'Multiplexing cắt các Request/Response thành các Binary Frame gắn `Stream ID` chạy xen kẽ song song trên đúng 1 kết nối TCP, xóa bỏ HTTP Head-of-Line Blocking.',
    },
    {
      id: 'm2-07-q2',
      kind: 'single',
      prompt: '`HTTP/3` chạy trên giao thức giao vận nào bên dưới?',
      options: [
        'TCP tối ưu hóa đa luồng kết hợp nén tiêu đề HPACK cổng 443',
        'QUIC xây trên nền UDP cổng 443 và tích hợp sẵn TLS 1.3',
        'SCTP tích hợp sẵn trong hệ điều hành chạy qua cổng TCP 80',
        'ICMP mở rộng gói tin nhị phân có xác nhận thứ tự hai chiều',
      ],
      correctIndex: 1,
      explanation:
        'HTTP/3 sử dụng giao thức `QUIC` xây dựng phía trên `UDP/443`, tích hợp sẵn `TLS 1.3` để gộp bắt tay còn 1 RTT và tách biệt hoàn toàn các luồng nhằm xóa TCP Head-of-Line Blocking.',
    },
    {
      id: 'm2-07-q3',
      kind: 'single',
      prompt: 'Tính năng nào của `QUIC` (HTTP/3) giúp điện thoại đang xem YouTube bước từ vùng Wi-Fi ra 4G mà kết nối không bị đứt?',
      options: [
        'Thuật toán nén tiêu đề QPACK lưu giữ trạng thái phiên trên bộ nhớ đệm CDN',
        'Connection Migration định danh kết nối bằng Connection ID độc lập IP',
        'Cơ chế Keep-Alive mở rộng cho phép giữ nguyên cặp IP cũ khi đổi sóng mạng',
        'Cơ chế Server Push chủ động gửi trước toàn bộ đoạn video dự phòng về máy',
      ],
      correctIndex: 1,
      explanation:
        'TCP định danh kết nối bằng bộ 4 `(IP, Port)` nên đổi mạng là đứt; còn QUIC dùng `Connection ID` độc lập với IP nên dù đổi từ Wi-Fi sang 4G kết nối vẫn chạy liên tục.',
    },
    {
      id: 'm2-07-q4',
      kind: 'incident',
      context:
        'Một trang báo điện tử vừa bật HTTP/2 trên Cloudflare nhưng vẫn giữ kỹ thuật cũ từ năm 2012 là tách ảnh ra 6 subdomain (`img1..img6.bao.vn`). Sau khi đo lại, thời gian tải trang lần đầu trên 4G thậm chí còn chậm hơn mong đợi.',
      prompt: 'Vì sao tách nhiều subdomain lại phản tác dụng trên HTTP/2?',
      options: [
        'Vì chuẩn HTTP/2 giới hạn trình duyệt chỉ được phép tải song song tối đa sáu tệp ảnh trên toàn bộ trang',
        'Mỗi subdomain buộc bắt tay DNS + TCP + TLS riêng, làm mất lợi ích Multiplexing và nén HPACK',
        'Vì Cloudflare không hỗ trợ kích hoạt nén Brotli và HTTP/2 cùng lúc trên các tên miền phụ tách riêng',
        'Vì mỗi subdomain bắt buộc phải mua chứng chỉ SSL riêng lẻ nên làm tăng gấp sáu lần kích thước gói tin',
      ],
      correctIndex: 1,
      explanation:
        'Domain Sharding là mẹo lách giới hạn 6 kết nối TCP của HTTP/1.1. Khi lên HTTP/2 và HTTP/3, gộp tài nguyên về ít domain nhất giúp tái sử dụng 1 kết nối ghép kênh duy nhất và tối ưu nén Header.',
    },
    {
      id: 'm2-07-q5',
      kind: 'single',
      prompt: 'Tại sao trên mạng 4G yếu có tỷ lệ mất gói cao (> 2%), `HTTP/2` đôi khi lại bị khựng nặng dù đã có Multiplexing?',
      options: [
        'Vì thuật toán nén HPACK buộc phải tắt hoàn toàn khi tỷ lệ mất gói trên mạng di động vượt ngưỡng quy định',
        'Mọi Stream dùng chung 1 kết nối TCP nên mất 1 gói sẽ gây TCP Head-of-Line Blocking chặn tất cả',
        'Vì trình duyệt di động tự động hạ kết nối HTTP/2 xuống HTTP/1.0 mỗi khi cường độ sóng 4G suy giảm mạnh',
        'Vì các khung Binary Frames của HTTP/2 có kích thước cố định quá lớn nên bị bộ định tuyến 4G phân mảnh',
      ],
      correctIndex: 1,
      explanation:
        'Tầng TCP bên dưới bắt buộc giao dữ liệu đúng thứ tự byte — chỉ cần 1 gói tin của Stream #1 bị rớt, kernel TCP phải giữ lại toàn bộ dữ liệu của Stream #2..#50 chờ gói đó gửi lại xong.',
    },
    {
      id: 'm2-07-q6',
      kind: 'incident',
      context:
        'Công ty bạn vừa bật HTTP/3 (QUIC) trên Cloudflare cho trang thương mại điện tử. Một quản trị viên lo lắng rằng nhân viên ở các ngân hàng/tòa nhà văn phòng có tường lửa chặn toàn bộ cổng `UDP/443` sẽ không vào được website nữa.',
      prompt: 'Điều gì thực sự xảy ra với những người dùng ngồi sau tường lửa chặn `UDP/443` đó?',
      options: [
        'Trình duyệt hiện màn hình lỗi kết nối và người dùng không thể truy cập cho tới khi admin tắt HTTP/3',
        'Trình duyệt tự động Fallback mượt mà về HTTP/2 qua TCP/443 mà người dùng không thấy lỗi',
        'Hệ thống CDN tự động hạ toàn bộ kết nối về giao thức HTTP/1.1 cổng 80 không mã hóa để vượt tường lửa',
        'Trình duyệt phải chờ hết thời gian timeout 60 giây của UDP rồi yêu cầu người dùng bấm tải lại trang',
      ],
      correctIndex: 1,
      explanation:
        'HTTP/3 luôn được triển khai song song với HTTP/2 (TCP/443). Khi UDP/443 bị chặn, trình duyệt phát hiện ngay và tự động sử dụng kết nối HTTP/2 dự phòng cực kỳ mượt mà.',
    },
  ],
  interview: [
    {
      question: 'Tại sao việc triển khai HTTP/3 không làm gián đoạn truy cập với các mạng doanh nghiệp chặn UDP/443?',
      answer:
        'HTTP/3 luôn chạy song song với HTTP/2 trên TCP/443. Server quảng bá khả năng hỗ trợ HTTP/3 qua header `Alt-Svc: h3=":443"` (hoặc bản ghi DNS `HTTPS/SVCB`). Khi trình duyệt thử kết nối QUIC qua UDP/443, nó dùng cơ chế dự phòng/đua kết nối tương tự Happy Eyeballs — nếu UDP bị tường lửa chặn hoặc không có phản hồi kịp thời, trình duyệt lập tức lùi mượt về `HTTP/2 (TCP/443)` mà người dùng không hề gặp lỗi.',
    },
    {
      question: 'Phân biệt chính xác `HTTP Head-of-Line Blocking` (HTTP/1.1) và `TCP Head-of-Line Blocking` (HTTP/2).',
      answer:
        '`HTTP HOL Blocking` xảy ra ở tầng ứng dụng trong HTTP/1.1: trên 1 kết nối TCP, request sau phải đợi request trước xử lý và trả lời xong hoàn toàn mới được đi tiếp. `HTTP/2` xóa được lỗi này nhờ Multiplexing (chạy xen kẽ nhiều Stream). Tuy nhiên `TCP HOL Blocking` xảy ra ở tầng giao vận (Layer 4): do mọi Stream HTTP/2 nằm chung 1 luồng byte TCP, chỉ cần mất 1 gói tin trên đường mạng, tầng TCP sẽ chặn giao toàn bộ các gói đến sau của mọi Stream khác cho tới khi gói mất được truyền lại thành công. `HTTP/3 (QUIC)` giải quyết dứt điểm bằng cách đưa khái niệm Stream độc lập xuống ngay tầng giao vận trên UDP.',
    },
    {
      question: 'Tại sao HTTP/3 không dùng lại thuật toán nén Header `HPACK` của HTTP/2 mà phải tạo ra `QPACK`?',
      answer:
        'Trong `HPACK` của HTTP/2, bảng từ điển nén động phụ thuộc chặt chẽ vào **thứ tự tuần tự tuyệt đối** của các gói tin TCP — nếu gói cập nhật từ điển đến sau thì toàn bộ các request phía sau không giải nén được. Trên HTTP/3 (QUIC), các Stream có thể đến đích không theo thứ tự (out-of-order) để tránh HOL Blocking; nếu dùng HPACK thì chính bảng nén Header lại gây ra HOL Blocking trở lại! Vì thế `QPACK` được thiết kế riêng cho QUIC để giải nén độc lập giữa các luồng.',
    },
  ],
  deliverable: {
    title: 'Viết bản đề xuất nâng cấp giao thức HTTP cho ứng dụng tin tức có 80% người dùng chạy 4G di động',
    brief:
      'Một trang tin tức Việt Nam hiện đang chạy `HTTP/1.1` trực tiếp từ 1 máy chủ VPS ở Singapore (chưa có CDN), và đội cũ từng áp dụng kỹ thuật tách ảnh ra 4 subdomain (`img1..img4.tintuc.vn`). Hãy viết đề xuất 4 bước nâng cấp ngắn gọn gửi Tech Lead, giải thích rõ **tại sao** mỗi bước lại tăng tốc rõ rệt trên mạng 4G di động và cách kiểm chứng kết quả.',
    rubric: [
      '30% Đề xuất đặt CDN có máy chủ biên tại Việt Nam và bật đồng thời `HTTP/2` + `HTTP/3 (QUIC)` (có fallback tự động)',
      '25% Giải thích chính xác lợi ích HTTP/3 cho 80% người dùng 4G: gộp bắt tay 1-RTT, xóa TCP HOL Blocking khi mất gói và giữ kết nối khi đổi Wi-Fi ↔ 4G',
      '25% Đề xuất gỡ bỏ kỹ thuật lỗi thời Domain Sharding (gộp 4 subdomain ảnh về 1 domain) để tiết kiệm DNS/TLS và tận dụng Multiplexing',
      '20% Nêu rõ cách kiểm chứng thực tế bằng Chrome DevTools (cột Protocol + Slow 4G Waterfall) và `curl.exe -v`',
    ],
    sampleSolution:
      '- **Bước 1 — Đặt CDN có PoP tại Việt Nam & bật HTTP/2 + HTTP/3 (QUIC):** Kết thúc kết nối TLS/QUIC ngay tại Hà Nội/TP.HCM thay vì kéo sang Singapore (giảm RTT từ ~55 ms xuống ~10 ms). Luôn bật song song `h2` và `h3` để trình duyệt tự fallback về `h2` nếu mạng văn phòng chặn UDP/443.\n- **Bước 2 — Lý do HTTP/3 bứt phá cho 80% khách 4G:** QUIC gộp bắt tay giao vận + TLS 1.3 còn đúng **1 RTT** (hoặc 0-RTT khi quay lại), xóa sạch **TCP Head-of-Line Blocking** khi mạng 4G chập chờn mất gói, và giữ phiên tải mượt nhờ **Connection Migration** khi độc giả di chuyển từ Wi-Fi sang 4G.\n- **Bước 3 — Gỡ bỏ Domain Sharding (gộp 4 subdomain ảnh `img1..img4` về 1 domain duy nhất):** Trên `h2`/`h3`, chia nhỏ subdomain gây lãng phí 3 lần phân giải DNS + bắt tay thừa và làm giảm hiệu quả nén Header (`HPACK`/`QPACK`). Gộp về 1 domain để tận dụng tối đa Multiplexing.\n- **Bước 4 — Đo đạc & kiểm chứng:** Mở Chrome DevTools → bật cột `Protocol` xác nhận hiển thị `h3` (và `h2` khi fallback); chạy `curl.exe -v -I` kiểm tra `ALPN: server accepted h2` và header `alt-svc: h3=":443"`; so sánh lại chỉ số LCP trước và sau nâng cấp trên chế độ **Slow 4G**.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Vì sao các trình duyệt lớn trên thực tế chỉ hỗ trợ `HTTP/2` qua `HTTPS` (mã hóa TLS) chứ không bật HTTP/2 trên `http://` thường, mặc dù chuẩn RFC 9113 vẫn định nghĩa `h2c`?',
      expectedPoints:
        'Có 2 lý do cốt lõi: (1) Nhiều thiết bị middlebox/proxy/firewall cũ trên Internet mặc định cổng 80 chỉ chứa văn bản HTTP/1.1 nên sẽ làm hỏng hoặc chặn đứng khung nhị phân `h2c`; (2) Chạy bên trong đường hầm TLS vừa tránh hoàn toàn can thiệp của middlebox, vừa cho phép thương lượng siêu nhanh không tốn thêm RTT nhờ tiện ích **ALPN** trong bắt tay TLS, đồng thời thúc đẩy mã hóa toàn bộ web.',
    },
    {
      role: 'Security Lead',
      question:
        'Vì `HTTP/3` chạy trên `UDP` — vốn nổi tiếng dễ bị giả mạo IP nguồn để tấn công khuếch đại (UDP Amplification DDoS) — giao thức `QUIC` làm thế nào để chống lại kiểu tấn công này?',
      expectedPoints:
        'QUIC áp dụng 2 quy tắc phòng thủ chặt chẽ trong RFC 9000: (1) Gói `Initial` đầu tiên từ Client bắt buộc phải được đệm (pad) lên tối thiểu **1.200 bytes** để kẻ tấn công không thể gửi gói nhỏ xíu kích hoạt gói phản hồi lớn; (2) Trước khi xác minh được địa chỉ IP thật của Client (qua Address Validation / Retry Token), Server bị **giới hạn cứng hệ số khuếch đại tối đa 3×** (không bao giờ gửi trả quá 3 lần số byte đã nhận từ địa chỉ chưa xác thực).',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Khi bật `HTTP/3` trên hệ thống chạy Load Balancer (nhiều máy chủ Edge đứng sau Anycast/L4 LB), tại sao việc định tuyến gói tin QUIC lại dễ bị lỗi nếu Load Balancer cũ chỉ định tuyến theo địa chỉ IP nguồn (4-tuple)?',
      expectedPoints:
        'Vì QUIC hỗ trợ **Connection Migration**: khi điện thoại đổi từ Wi-Fi sang 4G (hoặc NAT nhà mạng đổi cổng UDP), địa chỉ IP/Port nguồn thay đổi! Nếu L4 Load Balancer băm theo `(IP nguồn, Port nguồn)`, gói tin sẽ bị đẩy nhầm sang một máy chủ Edge khác không có trạng thái phiên mã hóa đó, làm đứt kết nối! Giải pháp là dùng Load Balancer hiểu QUIC (định tuyến dựa trên **QUIC Connection ID** đã mã hóa mã máy chủ bên trong theo chuẩn QUIC-LB).',
    },
  ],
};

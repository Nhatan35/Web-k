import type { Lesson } from '../../types';

export const m1_06_request_journey: Lesson = {
  slug: 'm1-06-request-journey',
  module: 1,
  order: 6,
  code: '1.6',
  title: 'Hành trình đầy đủ của một request',
  subtitle: 'Bài tổng hợp Module 1: Ghép trọn 6 tầng công nghệ từ cú bấm Enter đến lúc trang Shopee hiện ra hoàn chỉnh và cách đo từng mili-giây bằng curl.exe.',
  minutes: 20,
  level: 'intermediate',
  simulator: 'packet-journey',
  practicalGoal: {
    goal: 'Giúp bạn ghép nối toàn bộ kiến thức Module 1 (URL → DNS → IP/NAT → TCP → TLS → HTTP → Render) thành một bản đồ thống nhất, biết đo và bóc tách chính xác thời gian từng pha bằng curl.exe và Chrome DevTools để bắt đúng bệnh khi website chậm.',
    applications: [
      {
        situation: 'Website công ty bị khách chê "tải chậm quá" nhưng không rõ chậm do mạng, DNS, SSL hay Backend',
        howYouUseIt: 'Chạy 1 dòng `curl.exe -w` hoặc mở Chrome DevTools → Timing để nhìn đích xác pha nào chiếm nhiều ms nhất (DNS? TCP? TLS? TTFB? Download?) rồi giao đúng đội xử lý.',
      },
      {
        situation: 'Trả lời câu hỏi phỏng vấn kinh điển nhất ngành phần mềm: "Chuyện gì xảy ra khi gõ URL và bấm Enter?"',
        howYouUseIt: 'Trình bày mạch lạc, có số liệu ms và vòng RTT cho đủ 6 tầng công nghệ từ phân tích URL tới vẽ giao diện — gây ấn tượng vượt trội với nhà tuyển dụng.',
      },
      {
        situation: 'Tối ưu tốc độ tải trang lần đầu (Cold Load) cho khách hàng dùng 4G tại Việt Nam',
        howYouUseIt: 'Áp dụng đúng đòn bẩy cho từng pha: CDN gần VN (giảm RTT), bật TLS 1.3 / HTTP/2–3 (bớt RTT bắt tay), bỏ Redirect dây chuyền và thêm `<link rel="preconnect">`.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'QA / Performance', 'DevOps / SRE'],
  },
  outcomes: [
    'Ghép nối trơn tru toàn bộ 6 mắt xích của Module 1: Parse URL → `DNS` → `IP`/`NAT` → `TCP` → `TLS` → `HTTP` → Render',
    'Ước lượng được chi phí vòng `RTT` và mili-giây điển hình cho từng pha ở lần truy cập đầu (Cold) vs lần sau (Warm)',
    'Tính chính xác thời lượng riêng của từng pha từ các chỉ số tích lũy của `curl.exe -w` và Chrome DevTools Timing',
    'Tự tin chẩn đoán nút thắt hiệu năng (Mạng vs Server vs Payload) và trả lời trọn vẹn câu hỏi phỏng vấn kinh điển',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'https://shopee.vn', x: 110, y: 230 },
    { id: 'dns', kind: 'dns', label: 'DNS Resolver', sublabel: 'Tìm IP', x: 350, y: 100 },
    { id: 'router', kind: 'router', label: 'Router / ISP', sublabel: 'NAT & Định tuyến', x: 430, y: 360 },
    { id: 'server', kind: 'server', label: 'Web Server', sublabel: '143.92.73.10:443', x: 820, y: 230 },
  ],
  edges: [
    { from: 'browser', to: 'dns', label: '1. DNS Lookup' },
    { from: 'browser', to: 'router', label: 'LAN' },
    { from: 'router', to: 'server', label: '2. TCP + 3. TLS + 4. HTTP' },
  ],
  steps: [
    {
      title: 'Bước 1: 0 ms — Bạn gõ `https://shopee.vn` và bấm Enter',
      shortTitle: '0ms: Tách URL',
      phase: 'setup',
      body: 'Ngay khoảnh khắc bấm Enter, trình duyệt chưa gửi gói tin nào cả mà **phân tích URL** thành 3 mảnh: giao thức `https` (tức bắt buộc mã hóa TLS và chọn cổng mặc định **`443`**), tên miền `shopee.vn`, và đường dẫn tài nguyên `/` (trang chủ). Nếu tên miền nằm trong danh sách **HSTS**, trình duyệt thậm chí tự đổi `http://` sang `https://` ngay từ đầu!',
      visibleNodes: ['browser'],
      highlight: ['browser'],
      packets: [],
      metrics: { 'Thời gian': '0 ms', 'Cổng đích': '443 (HTTPS)' },
    },
    {
      title: 'Bước 2: Pha 1 — Tra cứu `DNS` để biến tên miền thành số IP',
      shortTitle: '1. Tra DNS',
      phase: 'solution',
      body: 'Trình duyệt kiểm tra lần lượt Browser Cache → OS Cache → file `hosts`. Nếu chưa có (Cache MISS), nó gửi truy vấn `UDP/53` (hoặc DoH) tới `DNS Resolver` qua 3 tầng Root → TLD `.vn` → `ns1.shopee.vn` để lấy IP **`143.92.73.10`**. Lần đầu tốn ~20–60 ms; các lần sau trong hạn `TTL` chỉ mất ~1 ms!',
      visibleNodes: ['browser', 'dns'],
      highlight: ['dns'],
      packets: [
        { from: 'browser', to: 'dns', type: 'dns', label: 'shopee.vn là IP nào?' },
        { from: 'dns', to: 'browser', type: 'response', label: '143.92.73.10 (TTL=300s)' },
      ],
      metrics: { 'Pha': 'DNS Lookup', 'Tích lũy': '~25 ms' },
    },
    {
      title: 'Bước 3: Pha 2 — Mở `Socket`, đi qua `NAT` và bắt tay 3 bước `TCP`',
      shortTitle: '2. NAT & TCP',
      phase: 'solution',
      body: 'Có IP rồi! Windows cấp cho tab Chrome một **cổng tạm** (ví dụ `55102`), đóng gói tin đi qua `Router` nhà (**NAT** đổi IP Private thành IP Public), vượt cáp quang tới `143.92.73.10:443` và bắt tay 3 bước `SYN` → `SYN-ACK` → `ACK`. Với server ở Singapore (`RTT ≈ 35 ms`), pha này tốn trọn **1 RTT ≈ 35 ms**.',
      visibleNodes: ['browser', 'router', 'server'],
      highlight: ['router'],
      packets: [
        { from: 'browser', to: 'router', type: 'syn', label: 'SYN (từ :55102)' },
        { from: 'router', to: 'server', type: 'syn', label: 'SYN (qua NAT)' },
        { from: 'server', to: 'browser', type: 'syn', label: 'SYN-ACK' },
        { from: 'browser', to: 'server', type: 'syn', label: 'ACK → ESTABLISHED' },
      ],
      metrics: { 'Pha': 'TCP Connect (1 RTT)', 'Tích lũy': '~60 ms' },
    },
    {
      title: 'Bước 4: Pha 3 — Bắt tay mã hóa `TLS 1.3` (HTTPS)',
      shortTitle: '3. Mã hóa TLS',
      phase: 'solution',
      body: 'Vì đây là `https://`, hai bên chưa được gửi dữ liệu trần ngay mà cần bắt tay **`TLS 1.3`** (tốn thêm **1 RTT ≈ 35 ms**; bản `TLS 1.2` cũ tốn tới 2 RTT). Server gửi chứng chỉ số để trình duyệt xác minh đúng là Shopee thật (chống giả mạo MITM), đồng thời hai bên thỏa thuận khóa phiên bí mật để mã hóa mọi dữ liệu sắp trao đổi.',
      visibleNodes: ['browser', 'router', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'server', type: 'event', label: 'ClientHello (TLS 1.3)' },
        { from: 'server', to: 'browser', type: 'event', label: 'Chứng chỉ + Khóa phiên ✓' },
      ],
      metrics: { 'Pha': 'SSL / TLS (1 RTT)', 'Tích lũy': '~95 ms' },
      callouts: [
        {
          kind: 'key',
          text: 'Chưa hề gửi 1 chữ HTTP nào mà ta đã tiêu tốn tới **~95 ms (DNS + 1 RTT TCP + 1 RTT TLS)**! Đó là lý do khoảng cách vật lý (`RTT`) tác động cực mạnh lên tốc độ web.',
        },
      ],
    },
    {
      title: 'Bước 5: Pha 4 — Gửi `HTTP GET /` mã hóa và chờ `TTFB`',
      shortTitle: '4. Gửi HTTP',
      phase: 'solution',
      body: 'Đường ống tin cậy và mã hóa đã sẵn sàng! Trình duyệt gửi yêu cầu **`GET / HTTP/2`** qua kênh TLS. Server giải mã, chạy code backend, truy vấn Database/Redis rồi đẩy byte phản hồi đầu tiên (`HTTP/2 200 OK`) ngược về. Khoảng thời gian chờ phản hồi này chính là **`TTFB` (Time To First Byte)** — gồm 1 RTT mạng + thời gian xử lý của Server.',
      visibleNodes: ['browser', 'router', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET / HTTP/2 (đã mã hóa)' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (Byte đầu tiên!)' },
      ],
      metrics: { 'Pha': 'TTFB (1 RTT + Backend)', 'Tích lũy': '~165 ms' },
    },
    {
      title: 'Bước 6: Pha 5 — Tải xong HTML, kéo tiếp CSS/JS/Ảnh và vẽ trang (Render)',
      shortTitle: '5. Tải HTML',
      phase: 'solution',
      body: 'Trình duyệt tải trọn bộ file HTML (Content Download), bắt đầu phân tích cây **DOM**. Khi đọc thấy các thẻ `<link>` (CSS), `<script>` (JavaScript) và `<img>` (ảnh sản phẩm), trình duyệt lập tức gửi hàng chục yêu cầu phụ để kéo đủ tài nguyên về rồi dựng khung hình, tô màu và hiển thị trang web hoàn chỉnh lên màn hình!',
      visibleNodes: ['browser', 'router', 'server'],
      highlight: ['browser'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'Tải song song CSS · JS · Ảnh' },
        { from: 'server', to: 'browser', type: 'response', label: 'Hoàn tất vẽ trang!' },
      ],
      metrics: { 'Tải xong trang': '~450 ms', 'Tổng thời gian': 'Chưa đầy nửa giây!' },
    },
    {
      title: 'Bước 7: Bí mật tăng tốc cho lần bấm tiếp theo — Keep-Alive & Multiplexing',
      shortTitle: '6. Keep-Alive',
      phase: 'solution',
      body: 'Nếu có 50 tấm ảnh trên trang chủ, trình duyệt có phải làm lại từ đầu 50 lần DNS + TCP + TLS không? **KHÔNG!** Nhờ **HTTP Keep-Alive** và **HTTP/2 Multiplexing**, trình duyệt giữ mở nguyên kết nối TCP + TLS vừa tạo để gửi song song hàng chục yêu cầu liền mạch — bỏ qua sạch 95 ms khởi động lạnh cho mọi tài nguyên tiếp theo!',
      visibleNodes: ['browser', 'router', 'server'],
      highlight: ['browser', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'Tái sử dụng ống TCP+TLS có sẵn' },
        { from: 'server', to: 'browser', type: 'response', label: 'Nhanh gấp 3–4× ⚡' },
      ],
      metrics: { 'Lần đầu (Cold)': '3–4 vòng RTT', 'Lần sau (Warm)': 'Chỉ 1 vòng RTT!' },
      callouts: [
        {
          kind: 'myth',
          title: 'Xóa bỏ hiểu nhầm',
          text: 'Mỗi tấm ảnh hay lời gọi API tới cùng máy chủ KHÔNG tạo kết nối TCP/TLS mới — chúng chạy chung trên đường ống đang mở sẵn!',
        },
      ],
    },
    {
      title: 'Bước 8: Biết đọc Timing bằng `curl.exe -w` và Chrome DevTools để bắt đúng bệnh',
      shortTitle: 'Soi Timing',
      phase: 'setup',
      body: 'Khi website chậm, kỹ sư không bao giờ đoán mò! Bằng `curl.exe -w` hoặc tab **Timing** trong Chrome DevTools, bạn tách rạch ròi từng pha: **DNS cao** → lỗi Resolver/TTL; **TCP/TLS cao** → máy chủ đặt quá xa (RTT lớn) hoặc còn dùng TLS 1.2 cũ; **TTFB cao đột biến** → Backend/SQL chậm; **Content Download cao** → ảnh/JS quá nặng chưa nén!',
      visibleNodes: ['browser', 'dns', 'router', 'server'],
      highlight: ['browser'],
      packets: [{ from: 'browser', to: 'server', type: 'event', label: 'Đo DNS | TCP | TLS | TTFB | Total' }],
      metrics: { 'Công cụ CLI': 'curl.exe -w', 'Công cụ UI': 'DevTools → Timing' },
      callouts: [
        {
          kind: 'changed',
          text: 'Cạm bẫy hay gặp khi đọc `curl.exe -w`: mọi biến `time_*` của curl đều là **thời gian tích lũy tính từ 0 ms**! Phải trừ giá trị pha trước mới ra thời lượng thật của từng pha.',
        },
      ],
    },
    {
      title: 'Bước 9: Chúc mừng bạn chinh phục trọn vẹn Module 1!',
      shortTitle: 'Chốt Module 1',
      phase: 'recap',
      body: 'Chỉ trong chưa đầy 0,5 giây sau cú bấm Enter, 6 lớp công nghệ bạn học suốt Module 1 đã phối hợp chính xác đến từng mili-giây: **Packet → IP/NAT → Port/Socket → TCP/UDP → DNS → TLS & HTTP**. Sang **Module 2**, ta sẽ mở cửa bước thẳng vào ngôn ngữ **HTTP** — nơi diễn ra mọi cuộc hội thoại của ứng dụng web!',
      visibleNodes: ['browser', 'dns', 'router', 'server'],
      packets: [
        { from: 'browser', to: 'dns', type: 'dns', label: '1. DNS' },
        { from: 'browser', to: 'server', type: 'request', label: '2. TCP + 3. TLS + 4. HTTP' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK ✓' },
      ],
      metrics: { 'Hoàn thành Module 1': '6 / 6 bài ✓', 'Chặng tiếp theo': 'Module 2: HTTP' },
      callouts: [
        {
          kind: 'good',
          text: 'Hãy làm xong bài Lab đo `vnexpress.net` vs `example.com` và thử tự giải 3 ca bệnh Timing ở tab Mentor trước khi sang Module 2 nhé!',
        },
      ],
    },
  ],
  theory: {
    intro:
      'Đây là bài "ráp mảnh ghép" quan trọng nhất của Module 1. Khi nắm trọn hành trình 6 chặng dưới đây cùng bảng phân rã mili-giây, bạn không chỉ trả lời xuất sắc câu hỏi phỏng vấn nổi tiếng nhất ngành phần mềm mà còn sở hữu kỹ năng chẩn đoán tốc độ mọi website như một Senior SRE.',
    beginnerAnalogy: {
      headline: 'Mở một trang web HTTPS giống hệt 6 bước đi mua hàng ở một tiệm vàng uy tín!',
      story:
        'Mỗi lần bạn gõ `https://shopee.vn` và bấm Enter, chỉ trong chưa đầy **nửa giây (450 ms)**, trình duyệt âm thầm hoàn thành đúng 6 bước giống như bạn đi mua hàng:\n1. **Đọc mẩu giấy ghi tên cửa hàng (`Parse URL`):** Thấy chữ `https://` nghĩa là tiệm có bảo vệ bảo mật (cổng 443), tên tiệm là `shopee.vn`, cần vào sảnh chính (`/`).\n2. **Tra Google Maps tìm địa chỉ số nhà (`DNS Lookup`):** Đổi tên `shopee.vn` thành tọa độ số `143.92.73.10`.\n3. **Tới trước cửa, gõ cửa chào 3 câu mở cổng (`TCP 3-Way Handshake`):** *"Alo tiệm mở cửa không? – Mở, mời vào! – Cảm ơn tôi bước vào đây!"* (Tốn 1 vòng đi-về `RTT`).\n4. **Soi giấy phép kinh doanh & thống nhất mật mã nói chuyện riêng (`TLS 1.3`):** Bạn kiểm tra chứng chỉ thật để chắc chắn không vào nhầm tiệm giả mạo, rồi hai bên chọn mật mã bí mật để không ai đứng ngoài nghe lén được (tốn thêm 1 `RTT`).\n5. **Đọc yêu cầu mua hàng & chờ nhân viên vào kho lấy món đầu tiên (`HTTP Request + TTFB`):** Bạn nói *"Cho tôi trang chủ!"*, nhân viên chạy vào kho lục sổ rồi mang món đầu tiên ra.\n6. **Mang hết túi hàng về bày biện ra bàn (`Content Download + Render`):** Bạn mang file HTML, ảnh, CSS về sắp xếp đẹp mắt lên màn hình — và **giữ nguyên cánh cửa đang mở** để lát lấy thêm đồ không phải gõ cửa lại từ đầu!',
      mapping: [
        {
          realLife: 'Tra Google Maps từ tên tiệm ra địa chỉ số nhà',
          techConcept: '`DNS` Lookup',
          meaning: 'Đổi tên miền `shopee.vn` sang IP `143.92.73.10` (1 ms nếu Cache HIT, 20–60 ms nếu MISS).',
        },
        {
          realLife: 'Gõ cửa chào 3 câu mở cổng giao dịch',
          techConcept: '`TCP` 3-Way Handshake',
          meaning: 'Thiết lập kênh truyền tin cậy qua NAT Router (tốn đúng 1 vòng `RTT`).',
        },
        {
          realLife: 'Kiểm tra giấy phép thật & nói bằng mật mã bí mật',
          techConcept: '`TLS` Handshake (HTTPS)',
          meaning: 'Xác thực danh tính máy chủ qua chứng chỉ số và mã hóa toàn bộ nội dung HTTP (1 RTT với TLS 1.3).',
        },
        {
          realLife: 'Thời gian chờ nhân viên chạy vào kho lấy món đầu tiên',
          techConcept: '`TTFB` (Time To First Byte)',
          meaning: 'Phản ánh trực tiếp tốc độ xử lý của Backend + Database + 1 vòng `RTT` mạng.',
        },
        {
          realLife: 'Giữ nguyên cửa mở để lần sau lấy đồ luôn không phải gõ cửa lại',
          techConcept: 'HTTP Keep-Alive & HTTP/2 Multiplexing',
          meaning: 'Tái sử dụng đường ống TCP + TLS đang mở để tải hàng chục ảnh/JS/API nhanh gấp 3–4 lần.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Bảng phân bổ thời gian chuẩn cho 1 lần truy cập đầu tiên (Cold Connection)',
        paragraphs: [
          'Giả sử bạn ngồi tại Hà Nội truy cập một website đặt máy chủ tại Singapore (có độ trễ vật lý `RTT ≈ 35 ms`). Hãy xem từng pha tiêu tốn bao nhiêu vòng `RTT` và tương ứng với tên nào trên tab **Timing** của Chrome DevTools:',
        ],
        table: {
          headers: ['Pha', 'Tên trong Chrome DevTools', 'Chi phí vòng RTT', 'Thời gian mẫu (SG)', 'Nếu tăng bất thường → Lỗi ở đâu?'],
          rows: [
            ['1. Tra tên miền', 'DNS Lookup', '0 (Cache) hoặc 1–3', '1 – 60 ms', 'DNS Resolver chậm, chưa cache hoặc chuỗi CNAME quá dài'],
            ['2. Bắt tay TCP', 'Initial connection', '1 RTT', '~35 ms', 'Máy chủ đặt quá xa (ví dụ Mỹ ~200 ms) hoặc mạng mất gói SYN'],
            ['3. Bắt tay TLS', 'SSL', '1 RTT (TLS 1.3) / 2 RTT (1.2)', '~35 ms', 'Server còn dùng TLS 1.2 cũ hoặc chứng chỉ cấu hình thiếu chuỗi'],
            ['4. Chờ phản hồi', 'Waiting for server response (`TTFB`)', '1 RTT + xử lý Server', '60 – 200 ms', '**Nút thắt Backend / Database** (SQL thiếu Index, thiếu Redis Cache)'],
            ['5. Tải dữ liệu', 'Content Download', 'Tùy dung lượng & Mbps', '10 – 100 ms', 'HTML/JS/Ảnh quá nặng, quên bật nén Gzip/Brotli hoặc chưa dùng CDN'],
          ],
        },
      },
      {
        heading: '2. Biểu đồ dòng thời gian trọn vẹn (Waterfall từ 0 ms tới lúc vẽ trang)',
        paragraphs: [
          'Nhìn tổng thể cả chuỗi thời gian nối tiếp nhau dưới đây, bạn sẽ hiểu ngay vì sao giảm `RTT` (đặt máy chủ/CDN gần khách) lại tạo hiệu ứng nhân: một lần giảm 100 ms ở `RTT` sẽ rút ngắn cùng lúc **3–4 pha liên tiếp** (TCP + TLS + HTTP) = tiết kiệm ngay **300–400 ms**!',
        ],
        code: {
          language: 'text',
          caption: 'Biểu đồ chuỗi thời gian của 1 Cold Request tới máy chủ Singapore (RTT ≈ 35 ms)',
          content: `0 ms   | [Parse URL] https://shopee.vn → giao thức HTTPS, cổng 443, path /
2 ms   | [DNS]       shopee.vn → 143.92.73.10           (~23 ms nếu MISS, 1 ms nếu HIT)
25 ms  | [TCP]       SYN → SYN-ACK → ACK (qua NAT)      (~35 ms = 1 RTT)
60 ms  | [TLS 1.3]   ClientHello ↔ ServerHello + Cert   (~35 ms = 1 RTT)
95 ms  | [HTTP/TTFB] GET / HTTP/2 → Backend + DB xử lý  (~70 ms = 1 RTT + 35 ms xử lý)
165 ms | [Download]  Tải xong HTML + giữ ống TCP+TLS kéo song song CSS/JS/Ảnh
450 ms | [Render]    Dựng DOM + CSSOM → Vẽ hoàn chỉnh lên màn hình trình duyệt!`,
        },
      },
      {
        heading: '3. Cách đọc chính xác biến tích lũy trong `curl.exe -w` trên Windows',
        paragraphs: [
          'Lệnh `curl.exe` có cờ `-w` (write-out) in ra chính xác từng mốc thời gian tính đến phần nghìn giây. Tuy nhiên, **rất nhiều người đọc sai** vì quên rằng mọi biến `time_*` của curl đều tính **tích lũy từ mốc `0.000s`**, KHÔNG phải thời lượng riêng của từng bước! Bạn cần làm phép trừ đơn giản:',
        ],
        code: {
          language: 'powershell',
          caption: 'Lệnh đo Timing chuẩn trên Windows PowerShell (dùng curl.exe và -o NUL bỏ qua nội dung HTML)',
          content: `curl.exe -o NUL -s -w "DNS: %{time_namelookup}s\\nTCP: %{time_connect}s\\nTLS: %{time_appconnect}s\\nTTFB: %{time_starttransfer}s\\nTotal: %{time_total}s\\n" https://shopee.vn`,
        },
        bullets: [
          '**Thời lượng DNS riêng:** `= time_namelookup`',
          '**Thời lượng bắt tay TCP riêng (≈ 1 RTT):** `= time_connect - time_namelookup`',
          '**Thời lượng bắt tay TLS riêng:** `= time_appconnect - time_connect`',
          '**Thời gian chờ Backend + 1 RTT (`TTFB` ròng):** `= time_starttransfer - time_appconnect`',
          '**Thời gian tải nội dung (Download):** `= time_total - time_starttransfer`',
        ],
      },
      {
        heading: '4. Điều gì xảy ra SAU khi tải HTML? (Sơ lược hành trình Browser Render)',
        paragraphs: [
          'Nhận xong gói tin HTML vẫn chưa phải điểm kết thúc! Trình duyệt chạy một dây chuyền dựng hình siêu tốc gọi là **Critical Rendering Path**: (1) Đọc mã HTML dựng cây **DOM**, (2) Tải và đọc file CSS dựng cây **CSSOM**, (3) Gộp DOM + CSSOM thành **Render Tree**, (4) Tính tọa độ từng khối (**Layout**), và (5) Tô màu từng điểm ảnh lên màn hình (**Paint**).',
          'Nhờ các thẻ gợi ý tải sớm như `<link rel="preconnect" href="https://api.shop.vn">`, kỹ sư Frontend có thể ra lệnh cho trình duyệt chạy trước bước DNS + TCP + TLS tới máy chủ API ngay trong lúc đang đọc HTML — tiết kiệm hàng trăm mili-giây!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Chi phí "Khởi động lạnh" (Cold Connection) nhân 4 lần trên mạng 4G độ trễ cao',
        scenario: 'Khách hàng ở vùng tỉnh dùng 4G yếu có `RTT = 150 ms`. Một lần truy cập mới tốn: DNS (150 ms) + TCP (150 ms) + TLS 1.3 (150 ms) + HTTP (150 ms) = **600 ms** trước cả khi server kịp chạy 1 dòng code!',
        impact: 'Trang web cảm giác chậm chạp nặng nề dù Backend tối ưu siêu nhanh chỉ mất 15 ms xử lý.',
        mitigation: 'Dùng CDN có PoP tại Việt Nam để kéo `RTT` xuống 15–30 ms, bật **HTTP/3 (QUIC)** (gộp TCP + TLS vào 1 RTT hoặc 0-RTT cho khách quay lại), và đặt `<link rel="preconnect">` cho domain API/CDN chính.',
      },
      {
        title: 'Tắc nghẽn hàng đợi 6 kết nối của trình duyệt (`Queueing / Stalled`)',
        scenario: 'Website cũ vẫn chạy HTTP/1.1 và tải 80 tấm ảnh sản phẩm từ cùng 1 domain `img.shop.vn`. Chrome giới hạn tối đa **6 kết nối TCP song song** trên mỗi domain.',
        impact: '74 tấm ảnh còn lại phải ngồi xếp hàng chờ tới lượt (cột `Queueing / Stalled` trong Chrome DevTools kéo dài 2–3 giây dù mạng còn thừa băng thông).',
        mitigation: 'Nâng cấp máy chủ/CDN lên **HTTP/2 hoặc HTTP/3** (ghép hàng trăm luồng song song trên duy nhất 1 kết nối TCP/QUIC) và bật `loading="lazy"` cho ảnh nằm phía dưới màn hình.',
      },
      {
        title: 'Chuỗi chuyển hướng nhiều tầng (`http://` → `https://` → `www.`) đốt sạch 500 ms',
        scenario: 'Người dùng bấm link cũ `http://shop.vn` → server trả `301` sang `https://shop.vn` → server lại trả `301` tiếp sang `https://www.shop.vn`.',
        impact: 'Trình duyệt phải làm đi làm lại 2–3 vòng TCP + TLS + HTTP nối tiếp nhau chỉ để tới được trang chủ, lãng phí 300–600 ms oan uổng.',
        mitigation: 'Gộp quy tắc chuyển hướng về **đúng 1 bước duy nhất** tới URL chính thức (`https://www.shop.vn`), đồng thời bật header **HSTS Preload** để trình duyệt tự vào thẳng HTTPS cổng `443` ngay từ đầu.',
      },
      {
        title: 'Đọc nhầm số tích lũy của `curl.exe -w` rồi báo sai nút thắt',
        scenario: 'Kỹ sư thấy `TLS: 0.25s`, `TTFB: 0.30s` vội kết luận "TLS quá chậm do chứng chỉ lỗi", trong khi `TCP` trước đó đã là `0.22s` (tức bản thân TLS chỉ mất `0.03s`!).',
        impact: 'Tốn thời gian kiểm tra nhầm cấu hình SSL thay vì xử lý nguyên nhân thật là kết nối TCP đi qua máy chủ ở xa.',
        mitigation: 'Luôn trừ số pha trước để lấy thời lượng riêng từng pha trước khi kết luận nút thắt.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Tối ưu tốc độ một website đang bị chê chậm',
        junior: 'Đoán mò rồi đi nén lại vài tấm ảnh hoặc xin sếp nâng cấp CPU máy chủ dù chưa từng đo biểu đồ Timing.',
        senior: 'Đo thực tế bằng `curl.exe -w` và Chrome DevTools Timing để tách rõ ms của từng pha (DNS, TCP, TLS, TTFB, Download), xác định đúng 1 nút thắt lớn nhất rồi mới ra tay tối ưu.',
      },
      {
        topic: 'Trả lời câu hỏi phỏng vấn "Chuyện gì xảy ra khi gõ URL và nhấn Enter?"',
        junior: 'Trả lời vỏn vẹn 1 câu: "Trình duyệt gửi request lên server, server trả HTML về hiện lên màn hình".',
        senior: 'Đi mạch lạc qua đủ 6 chặng (URL/HSTS → DNS Cache/3 tầng → IP/NAT → TCP 3-Way Handshake → TLS 1.3 → HTTP/2 + TTFB → DOM/CSSOM Render), gắn kèm ước lượng RTT/ms và khả năng tái sử dụng kết nối.',
      },
      {
        topic: 'Giải thích yếu tố bảo mật trong hành trình HTTPS',
        junior: 'Nghĩ rằng hễ có ổ khóa HTTPS thì nhà mạng ISP không biết bất kỳ thông tin gì về việc mình đang vào trang nào.',
        senior: 'Hiểu rõ: HTTPS mã hóa trọn vẹn đường dẫn URL (`/don-hang/123`), Headers, Cookie, mật khẩu và HTML/JSON; nhưng ISP vẫn có thể thấy IP đích và tên miền gốc (qua DNS thường hoặc SNI) trừ khi bật DoH + ECH.',
      },
    ],
    myths: [
      {
        myth: 'Mỗi tấm ảnh hay file JS trên trang web đều phải chạy lại từ đầu DNS + bắt tay TCP + bắt tay TLS.',
        truth:
          'Hoàn toàn không! Nhờ **HTTP Keep-Alive** (HTTP/1.1) và **Multiplexing** (HTTP/2, HTTP/3), trình duyệt tái sử dụng nguyên đường ống TCP + TLS đã mở sẵn để kéo hàng chục tài nguyên song song.',
      },
      {
        myth: 'Giá trị `time_appconnect` trong `curl.exe -w` là thời gian riêng của pha bắt tay TLS.',
        truth:
          'Sai! Trong `curl.exe`, mọi biến `time_*` đều là **thời gian tích lũy tính từ 0**. Thời gian riêng của pha TLS phải bằng `time_appconnect - time_connect`.',
      },
      {
        myth: 'Nếu chỉ số `TTFB` chậm (ví dụ 2.500 ms) thì chắc chắn do mạng Internet của người dùng yếu.',
        truth:
          'Hãy đối chiếu với pha `TCP`: nếu `TCP` chỉ mất `20 ms` (mạng rất khỏe) mà `TTFB` tới `2.500 ms` thì 99% thủ phạm là **Backend hoặc Database trên máy chủ xử lý chậm**, hoàn toàn không phải lỗi mạng!',
      },
    ],
    references: [
      { label: 'High Performance Browser Networking — Ilya Grigorik (Sách chuẩn miễn phí)', url: 'https://hpbn.co/' },
      { label: 'curl Official Manual — Write-Out Timing Variables (-w)', url: 'https://curl.se/docs/manpage.html#-w' },
      { label: 'web.dev — Optimize Time to First Byte (TTFB)', url: 'https://web.dev/articles/optimize-ttfb' },
      { label: 'Chrome DevTools Docs — Understand Network Timing', url: 'https://developer.chrome.com/docs/devtools/network/reference/#timing-explanation' },
    ],
  },
  realWorld: [
    {
      app: 'Amazon, Shopee & Google Search',
      tag: 'Tác động kinh doanh',
      title: 'Cắt giảm 100 ms độ trễ tạo ra hàng chục triệu USD doanh thu như thế nào?',
      story:
        'Amazon từng công bố thí nghiệm nổi tiếng cho thấy cứ mỗi **100 ms chậm thêm** ở thời gian phản hồi trang web làm giảm trực tiếp khoảng **1% doanh số bán hàng**; còn Google ghi nhận trễ thêm 500 ms làm giảm 20% lượng tìm kiếm. Chính vì vậy các sàn thương mại điện tử lớn tại Việt Nam như Shopee, Lazada, Tiki đều đầu tư mạnh vào CDN đặt máy chủ biên ngay tại Hà Nội/TP.HCM (kéo `RTT` từ 180 ms xuống 15 ms), nâng cấp TLS 1.3 và HTTP/3 để cắt tối đa số vòng bắt tay.',
      takeaway: 'Hiểu từng mili-giây trong hành trình request không chỉ là kiến thức kỹ thuật mà là đòn bẩy kinh doanh trực tiếp.',
    },
    {
      app: 'VNExpress & Báo điện tử Việt Nam',
      tag: 'TTFB vs Download',
      title: 'Tại sao trang chủ VNExpress mở gần như tức thì chỉ trong ~150 ms?',
      story:
        'Khi bạn đo `vnexpress.net` bằng `curl.exe -w`, bạn sẽ thấy những con số ấn tượng: máy chủ đặt ngay tại Việt Nam nên `TCP` chỉ ~10–15 ms, `TLS 1.3` thêm ~15 ms, và nhờ hệ thống Cache biên (Edge Cache) trả thẳng HTML dựng sẵn mà không cần chọc vào Database cho từng độc giả, `TTFB` giữ ở mức cực thấp **< 80–120 ms**!',
      takeaway: 'Kết hợp máy chủ gần người dùng (RTT thấp) + Cache trang ở tầng biên (TTFB thấp) là công thức vàng cho tốc độ web.',
    },
    {
      app: 'Sự cố Redirect dây chuyền trên website doanh nghiệp',
      tag: 'Tối ưu thực chiến',
      title: 'Tiết kiệm ngay 420 ms mỗi lần khách bấm link quảng cáo chỉ bằng 1 dòng cấu hình',
      story:
        'Một chiến dịch quảng cáo Facebook chạy link `http://thuonghieu.vn/khuyen-mai` bị khách than load chậm trên 4G. Kỹ sư đo `curl.exe -L -v` phát hiện 2 bước redirect nối tiếp (`http://thuonghieu.vn` → `https://thuonghieu.vn` → `https://www.thuonghieu.vn`), đốt thêm 2 vòng TCP + TLS (~420 ms) trước khi tải nội dung thật. Chỉ cần đổi link quảng cáo thẳng sang URL cuối và gộp quy tắc 301 còn 1 bước + bật HSTS, tỷ lệ thoát trang (Bounce Rate) giảm ngay 14%!',
      takeaway: 'Luôn kiểm tra chuỗi redirect và HSTS khi tối ưu tốc độ truy cập lần đầu trên di động.',
    },
  ],
  lab: {
    summary: 'Dùng script Node.js có sẵn và lệnh `curl.exe -w` trên Windows PowerShell để đo chính xác 5 pha (DNS → TCP → TLS → TTFB → Total), sau đó đối chiếu với tab **Timing** trong Chrome DevTools.',
    tools: ['PowerShell', 'Node.js', 'curl.exe', 'Chrome DevTools'],
    folderPath: 'labs/m1-06-measure-timing',
    steps: [
      {
        title: 'Bước 1: Đo hành trình 5 pha của một trang đặt tại Việt Nam (`vnexpress.net`)',
        instruction: 'Chạy script `measure.mjs` trong thư mục bài lab để đo thời gian tích lũy DNS, TCP, TLS, TTFB và Total tới `https://vnexpress.net`.',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-06-measure-timing\\solution\\measure.mjs https://vnexpress.net',
        expectedOutput: 'Target: https://vnexpress.net\nDNS: 0.014s | TCP: 0.026s | TLS: 0.052s | TTFB: 0.125s | Total: 0.175s',
        tip: 'Thử trừ nhẩm: TCP ròng = `0.026 - 0.014 = 12 ms` (≈ 1 RTT nội địa!), TLS ròng = `0.052 - 0.026 = 26 ms`.',
      },
      {
        title: 'Bước 2: So sánh với một trang đặt máy chủ ở nước ngoài (`example.com`)',
        instruction: 'Chạy lại script trên với `https://example.com` và so sánh hiệu số `TCP - DNS` với kết quả VNExpress ở Bước 1.',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-06-measure-timing\\solution\\measure.mjs https://example.com',
        expectedOutput: 'Target: https://example.com\nDNS: 0.018s | TCP: 0.185s | TLS: 0.360s | TTFB: 0.540s | Total: 0.565s',
      },
      {
        title: 'Bước 3: Tự tay chạy lệnh `curl.exe -w` trực tiếp không cần script',
        instruction: 'Gõ trực tiếp câu lệnh `curl.exe` với cờ `-w` để đo `https://shopee.vn` — đây là câu lệnh tủ mà kỹ sư SRE nào cũng nhớ khi trực sự cố!',
        command: 'curl.exe -o NUL -s -w "DNS: %{time_namelookup}s\\nTCP: %{time_connect}s\\nTLS: %{time_appconnect}s\\nTTFB: %{time_starttransfer}s\\nTotal: %{time_total}s\\n" https://shopee.vn',
        expectedOutput: 'DNS: 0.015s\nTCP: 0.048s\nTLS: 0.086s\nTTFB: 0.168s\nTotal: 0.215s',
        tip: 'Cờ `-o NUL` trên Windows bỏ qua phần nội dung HTML để màn hình chỉ in gọn 5 dòng số liệu Timing (trên Mac/Linux mới là `/dev/null`).',
      },
      {
        title: 'Bước 4: Đối chiếu trực tiếp với biểu đồ màu trong Chrome DevTools → Timing',
        instruction: 'Mở Chrome → bấm **`F12`** → tab **Network** → tích chọn **Disable cache** → mở `https://example.com` → bấm vào dòng request đầu tiên → chọn tab con **Timing**. So sánh các thanh màu **DNS Lookup**, **Initial connection**, **SSL**, **Waiting for server response (TTFB)** và **Content Download** với số liệu bạn vừa đo bằng `curl.exe`!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong kết quả `curl.exe -w`, giá trị `TLS` (`time_appconnect`) luôn lớn hơn `TCP` (`time_connect`)? Làm sao tính thời gian riêng của pha TLS?',
      'Nếu bạn đo được `DNS = 5 ms`, `TCP = 20 ms`, `TLS = 45 ms`, nhưng `TTFB = 2.600 ms`, bạn sẽ gọi đội Mạng/ISP hay đội Backend/Database vào xử lý?',
      'Vì sao khi bạn chạy lệnh `curl.exe -w` lần thứ 2 ngay sau lần 1, chỉ số `DNS` thường tụt mạnh từ ~20 ms xuống ~1–2 ms nhưng chỉ số `TCP` vẫn giữ nguyên?',
    ],
  },
  quiz: [
    {
      id: 'm1-06-q1',
      kind: 'single',
      prompt: 'Thứ tự chính xác của các pha khi trình duyệt truy cập `https://shopee.vn` lần đầu tiên (chưa có Cache) là gì?',
      options: [
        'HTTP → TLS → TCP → DNS',
        'DNS → TCP → TLS → HTTP',
        'TCP → DNS → HTTP → TLS',
        'TLS → DNS → TCP → HTTP',
      ],
      correctIndex: 1,
      explanation: 'Phải có địa chỉ IP (`DNS`) mới mở được kết nối (`TCP`), phải có đường ống TCP mới bắt tay mã hóa (`TLS`), cuối cùng mới gửi được yêu cầu (`HTTP`).',
    },
    {
      id: 'm1-06-q2',
      kind: 'incident',
      context: 'Kết quả đo tích lũy bằng `curl.exe -w` cho một trang thanh toán: `DNS = 0.008s`, `TCP = 0.025s`, `TLS = 0.055s`, `TTFB = 3.200s`, `Total = 3.240s`.',
      prompt: 'Nút thắt cổ chai (bottleneck) đang nằm chính xác ở đâu?',
      options: [
        'Băng thông tải xuống quá thấp hoặc file HTML quá nặng chưa bật nén Gzip',
        'Khoảng cách vật lý tới máy chủ quá xa khiến bắt tay TCP và TLS mất hơn 3 giây',
        'Backend hoặc Database xử lý quá lâu (~3,14s) trước byte đầu tiên',
        'Hệ thống DNS của nhà mạng phản hồi chậm và không lưu bộ nhớ đệm cục bộ',
      ],
      correctIndex: 2,
      explanation: 'DNS (8 ms), TCP ròng (17 ms), TLS ròng (30 ms) và Download (40 ms) đều rất nhanh. Riêng pha chờ server xử lý (`3.200 - 0.055 = 3.145s`) chiếm tới 97% tổng thời gian → thủ phạm là Backend/DB!',
    },
    {
      id: 'm1-06-q3',
      kind: 'incident',
      context: 'Bạn đo một website đặt ở nước ngoài bằng `curl.exe -w` thu được (tích lũy): `DNS = 0.010s`, `TCP = 0.230s`, `TLS = 0.670s`, `TTFB = 0.920s`, `Total = 0.960s`.',
      prompt: 'Nhận định nào sau đây phân tích ĐÚNG hai vấn đề của trang web này?',
      options: [
        'Pha TLS tốn 670 ms do chứng chỉ bị lỗi và pha TTFB tốn 920 ms do truy vấn SQL rất chậm',
        'Server đặt xa (TCP ròng 220 ms ≈ 1 RTT) và dùng TLS 1.2 (TLS ròng 440 ms)',
        'File HTML trả về nặng chưa bật nén Brotli và trình duyệt bị nghẽn hàng đợi 6 kết nối',
        'DNS phân giải sai vùng địa lý khiến pha Download tốn gần 1 giây mới hoàn tất trang',
      ],
      correctIndex: 1,
      explanation: 'TCP ròng = `0.230 - 0.010 = 220 ms` (chính là 1 RTT rất xa, tầm Hà Nội ↔ Mỹ). TLS ròng = `0.670 - 0.230 = 440 ms` (đúng bằng 2 × RTT → dấu hiệu của TLS 1.2 cũ!). Cần đưa CDN/Server về gần VN và nâng lên TLS 1.3.',
    },
    {
      id: 'm1-06-q4',
      kind: 'single',
      prompt: 'Vì sao khi một trang web tải 50 tấm ảnh từ cùng 1 máy chủ, trình duyệt không phải thực hiện lại 50 lần bắt tay TCP và TLS?',
      options: [
        'Tái sử dụng kết nối đã mở nhờ HTTP Keep-Alive và HTTP/2 Multiplexing',
        'Tài nguyên tĩnh như ảnh và CSS được tải trực tiếp qua UDP nên không cần bắt tay',
        'Hệ điều hành tự gộp 50 yêu cầu HTTP thành 1 gói tin Ethernet duy nhất trước khi gửi',
        'Trình duyệt chỉ cần mã hóa TLS cho file HTML chính, còn 50 ảnh tải qua HTTP thường',
      ],
      correctIndex: 0,
      explanation: 'Kết nối bền vững (Keep-Alive) và ghép nhiều luồng (Multiplexing trong HTTP/2–3) cho phép tái sử dụng ngay ống TCP + TLS có sẵn, tiết kiệm hàng chục vòng RTT.',
    },
    {
      id: 'm1-06-q5',
      kind: 'single',
      prompt: 'Ở pha bắt tay `TLS` của HTTPS, ngoài việc mã hóa dữ liệu trên đường truyền, mục đích sống còn thứ hai là gì?',
      options: [
        'Nén toàn bộ HTTP Headers và payload HTML bằng Brotli để tiết kiệm băng thông',
        'Ẩn hoàn toàn địa chỉ IP đích khỏi mọi Router trung gian và nhà mạng ISP',
        'Kiểm tra độ tin cậy từng gói tin và tự gửi lại khi đường truyền bị rớt gói',
        'Xác thực danh tính máy chủ qua chứng chỉ số để chống giả mạo',
      ],
      correctIndex: 3,
      explanation: 'Mã hóa mà không xác thực danh tính sẽ vô nghĩa nếu bạn đang mã hóa dữ liệu gửi thẳng cho hacker giả mạo! Chứng chỉ số TLS giúp xác nhận đúng chủ sở hữu tên miền.',
    },
    {
      id: 'm1-06-q6',
      kind: 'single',
      prompt: 'Nếu chuyển máy chủ của một sàn thương mại điện tử phục vụ khách Việt Nam từ Mỹ (RTT ~200 ms) về Singapore/Việt Nam (RTT ~20 ms), tác động lớn nhất là gì?',
      options: [
        'Giảm dung lượng tải xuống của ảnh và bundle JavaScript xuống khoảng 10 lần',
        'Giảm mạnh đồng thời các pha TCP, TLS và TTFB cho mỗi kết nối mới',
        'Bỏ qua hoàn toàn pha tra cứu DNS vì máy chủ nằm trong cùng hạ tầng nhà mạng',
        'Tăng tốc độ xử lý câu lệnh SQL trong Database lên gấp 10 lần nhờ gần người dùng',
      ],
      correctIndex: 1,
      explanation: 'Giảm `RTT` từ 200 ms xuống 20 ms tạo hiệu ứng cộng dồn ở mọi pha cần hỏi–đáp mạng (TCP 1 RTT + TLS 1 RTT + HTTP 1 RTT), cắt ngay hơn nửa giây cho mỗi lượt truy cập mới.',
    },
  ],
  interview: [
    {
      question: 'Hãy trả lời trọn vẹn câu hỏi phỏng vấn kinh điển: "Chuyện gì xảy ra khi bạn gõ https://shopee.vn vào Chrome và bấm Enter?"',
      answer:
        '1) **Parse URL & HSTS:** Chrome tách giao thức `https` (cổng `443`), tên miền `shopee.vn`, đường dẫn `/`. 2) **DNS Lookup:** Kiểm tra Browser Cache → OS Cache → `hosts` → hỏi Recursive Resolver qua 3 tầng Root → TLD `.vn` → Authoritative NS lấy IP (`143.92.73.10`, lưu theo TTL). 3) **IP/NAT & TCP Handshake:** Mở Socket với Ephemeral Port, qua NAT Router nhà tới IP đích:443, bắt tay 3 bước `SYN` → `SYN-ACK` → `ACK` (1 RTT). 4) **TLS 1.3 Handshake:** Xác thực chứng chỉ số của Shopee và tạo khóa phiên mã hóa đối xứng (1 RTT). 5) **HTTP Request & TTFB:** Gửi `GET / HTTP/2` mã hóa; server xử lý backend/DB và trả `200 OK` kèm HTML. 6) **Download & Render:** Chrome dựng DOM/CSSOM, tái sử dụng kết nối đang mở (Keep-Alive/Multiplexing) tải song song CSS, JS, ảnh và vẽ trang hoàn chỉnh lên màn hình.',
    },
    {
      question: 'Bạn dùng `curl.exe -w` đo thấy `DNS: 0.01s`, `TCP: 0.03s`, `TLS: 0.06s`, `TTFB: 0.12s`, `Total: 4.50s`. Hãy chẩn đoán nguyên nhân và đề xuất cách xử lý.',
      answer:
        'Trừ thời gian tích lũy ta có: DNS 10 ms, TCP 20 ms, TLS 30 ms, xử lý server 60 ms — cả mạng lẫn Backend đều cực nhanh! Nút thắt duy nhất nằm ở **Content Download = `4.50 - 0.12 = 4.38 giây`** (97% tổng thời gian). Nguyên nhân là dung lượng phản hồi (Payload) quá lớn hoặc băng thông tải xuống thấp. Giải pháp: bật nén **Brotli / Gzip**, tối ưu dung lượng JSON/HTML (phân trang API, cắt bỏ dữ liệu thừa), nén ảnh sang WebP/AVIF, chia nhỏ bundle JS và đẩy tài nguyên tĩnh lên CDN.',
    },
    {
      question: 'Thẻ `<link rel="preconnect">` trong HTML hoạt động như thế nào và giúp tăng tốc pha nào trong hành trình request?',
      answer:
        'Khi trình duyệt đang tải HTML từ `shop.vn` nhưng biết chắc lát nữa trang sẽ phải gọi API ở `api.shop.vn` hoặc tải ảnh từ `cdn.shop.vn`, thẻ `<link rel="preconnect" href="https://api.shop.vn">` ra lệnh cho trình duyệt **chạy sớm trước 3 pha khởi động lạnh (`DNS` + `TCP` + `TLS`)** tới `api.shop.vn` ngay lập tức ở chế độ nền. Khi JavaScript thực sự gọi `fetch("https://api.shop.vn/...")`, đường ống đã mở sẵn nên đi thẳng vào pha gửi HTTP, tiết kiệm ngay 100–300 ms!',
    },
  ],
  deliverable: {
    title: 'Báo cáo chẩn đoán hiệu năng cho 3 website có triệu chứng Timing khác nhau',
    brief: `Bạn đo curl.exe -w (lưu ý giá trị curl là thời gian TÍCH LŨY tính từ 0) cho 3 trang web và thu được:
- Web A: DNS = 0.01s | TCP = 0.03s | TLS = 0.06s | TTFB = 2.85s | Total = 2.90s
- Web B: DNS = 0.01s | TCP = 0.24s | TLS = 0.72s | TTFB = 1.00s | Total = 1.15s
- Web C: DNS = 0.01s | TCP = 0.03s | TLS = 0.06s | TTFB = 0.12s | Total = 4.60s

Với từng trang (A, B, C), hãy viết báo cáo chẩn đoán gồm:
1) Bảng tính thời lượng RIÊNG của từng pha (không tích lũy)
2) Kết luận chính xác nút thắt cổ chai nằm ở đâu
3) Đề xuất 2 giải pháp kỹ thuật trúng đích nhất.`,
    rubric: [
      '30% Trừ đúng thời gian tích lũy để ra thời lượng thực của cả 5 pha cho 3 trang (TCP = connect - dns, TLS = appconnect - connect...)',
      '30% Khoanh vùng chính xác 3 nút thắt: A = Backend/DB (2,79s), B = Server đặt quá xa + TLS 1.2 (RTT ~230ms, TLS 480ms), C = Download Payload quá nặng (4,48s)',
      '25% Đề xuất đúng cặp giải pháp kỹ thuật tương ứng cho từng bệnh (SQL Index/Redis cho A; CDN gần VN + TLS 1.3 cho B; Brotli/WebP/Code-splitting cho C)',
      '15% Trình bày súc tích, rõ ràng như báo cáo gửi Tech Lead / SRE',
    ],
    sampleSolution: `1) Web A — Nút thắt: Xử lý Backend / Database quá chậm
- Thời lượng riêng: DNS 10 ms · TCP 20 ms · TLS 30 ms · Xử lý Server + 1 RTT = 2.790 ms · Download 50 ms.
- Chẩn đoán: Mạng (RTT ~20 ms) và kích thước trang cực tốt, nhưng Backend mất gần 2,8 giây mới trả ra byte đầu tiên.
- Giải pháp: (a) Soi Slow Query Log tối ưu truy vấn SQL / thêm Index; (b) Thêm tầng Cache Redis/Edge Cache cho dữ liệu hay đọc và xử lý bất đồng bộ các tác vụ nặng.

2) Web B — Nút thắt: Khoảng cách vật lý quá xa (RTT ~230 ms) + đang dùng TLS 1.2 cũ (2 RTT)
- Thời lượng riêng: DNS 10 ms · TCP 230 ms (≈ 1 RTT) · TLS 480 ms (≈ 2 RTT!) · Server + 1 RTT = 280 ms · Download 150 ms.
- Chẩn đoán: Backend xử lý thật chỉ khoảng 50 ms (280 - 230 ms), nhưng khoảng cách mạng quá xa (cỡ Việt Nam ↔ Mỹ) cộng thêm TLS 1.2 tốn 2 RTT làm pha khởi động ngốn gần 1 giây!
- Giải pháp: (a) Đặt máy chủ hoặc CDN PoP tại Việt Nam/Singapore để kéo RTT từ 230 ms xuống ~20–35 ms; (b) Nâng cấp lên TLS 1.3 + HTTP/3 (QUIC) để cắt giảm số vòng bắt tay.

3) Web C — Nút thắt: Content Download quá nặng (4,48 giây)
- Thời lượng riêng: DNS 10 ms · TCP 20 ms · TLS 30 ms · TTFB ròng 60 ms · Download = 4.480 ms.
- Chẩn đoán: Mạng nhanh và Backend trả byte đầu rất nhanh, nhưng nội dung trả về quá cồng kềnh.
- Giải pháp: (a) Bật nén Brotli/Gzip trên Nginx/CDN và phân trang dữ liệu JSON; (b) Tối ưu ảnh sang WebP/AVIF, tách nhỏ JavaScript bundle (code-splitting) và lazy-load.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu khách hàng gõ `http://shopee.vn` (thiếu chữ `s`), hành trình có bị tốn thêm chi phí thời gian đáng kể không? Cơ chế nào giải quyết triệt để?',
      expectedPoints: 'Có! Trình duyệt phải mở 1 kết nối tới cổng `80` (tốn 1 RTT TCP + 1 RTT HTTP) chỉ để nhận mã chuyển hướng `301/307` sang `https://shopee.vn`, rồi mới làm lại từ đầu TCP + TLS + HTTP trên cổng `443` — tốn oan thêm 2 RTT (~70–400 ms). Cơ chế **HSTS (HTTP Strict Transport Security) & HSTS Preload** báo trình duyệt tự động nâng cấp thẳng lên `https://` cổng `443` ngay từ nội bộ trình duyệt mà không tốn vòng gọi cổng 80.',
    },
    {
      role: 'Security Lead',
      question: 'Trong toàn bộ hành trình HTTPS từ máy khách tới `https://shopee.vn/don-hang/12345`, phần nào vẫn bị lộ ra cho nhà mạng ISP thấy và phần nào được mã hóa tuyệt đối?',
      expectedPoints: 'Nhà mạng ISP vẫn thấy được **địa chỉ IP đích**, **Port 443**, kích thước/thời điểm gói tin, và **tên miền gốc `shopee.vn`** (qua truy vấn DNS truyền thống nếu không bật DoH, và qua trường `SNI` trong gói TLS ClientHello trừ khi bật ECH). Tuy nhiên đường dẫn chi tiết (`/don-hang/12345`), Query String, toàn bộ HTTP Headers, Cookie, mật khẩu và nội dung HTML/JSON đều được TLS mã hóa 100%.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao khi chạy `curl.exe -w` 2 lần liên tiếp tới cùng 1 URL, lần 2 thường nhanh hơn lần 1 dù mỗi lệnh `curl.exe` đều mở kết nối TCP mới hoàn toàn?',
      expectedPoints: 'Có 2 nguyên nhân chính: (1) Ở phía máy bạn, pha **`DNS Lookup`** ở lần 2 trúng **Windows OS DNS Cache** nên tụt từ ~25 ms xuống ~1 ms; (2) Ở phía hạ tầng đích, CDN Edge Cache và bộ nhớ đệm ứng dụng/Database đã được làm nóng (Cache Warm-up) sau lần 1 nên pha **`TTFB`** ở lần 2 cũng giảm đáng kể.',
    },
  ],
};

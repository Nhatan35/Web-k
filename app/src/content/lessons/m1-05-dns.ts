import type { Lesson } from '../../types';

export const m1_05_dns: Lesson = {
  slug: 'm1-05-dns',
  module: 1,
  order: 5,
  code: '1.5',
  title: 'DNS — từ tên miền ra IP',
  subtitle: 'Danh bạ phân tán khổng lồ của Internet: cách "shopee.vn" biến thành "143.92.73.10" trong tích tắc.',
  minutes: 15,
  level: 'intermediate',
  simulator: 'dns-resolver',
  outcomes: [
    'Hiểu cấu trúc phân cấp DNS: Browser/OS Cache → Resolver → Root → TLD → Authoritative NS',
    'Hiểu vai trò của TTL và lý do lần truy cập thứ 2 chỉ mất 1 ms',
    'Phân biệt các bản ghi DNS phổ biến: A, AAAA, CNAME, MX, TXT, NS',
    'Biết dùng nslookup và ipconfig /flushdns để chẩn đoán sự cố tên miền',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'Hỏi shopee.vn', x: 110, y: 230 },
    { id: 'resolver', kind: 'dns', label: 'ISP Resolver', sublabel: '1.1.1.1 / 8.8.8.8', x: 370, y: 230 },
    { id: 'root', kind: 'dns', label: 'Root Server (.)', sublabel: '13 cụm toàn cầu', x: 760, y: 80 },
    { id: 'tld', kind: 'dns', label: 'TLD Server (.vn)', sublabel: 'VNNIC quản lý', x: 760, y: 230 },
    { id: 'auth', kind: 'server', label: 'Authoritative NS', sublabel: 'ns1.shopee.vn', x: 760, y: 380 },
  ],
  edges: [
    { from: 'browser', to: 'resolver', label: 'UDP/53' },
    { from: 'resolver', to: 'root', label: '1. Hỏi Root' },
    { from: 'resolver', to: 'tld', label: '2. Hỏi .vn' },
    { from: 'resolver', to: 'auth', label: '3. Hỏi NS gốc' },
  ],
  steps: [
    {
      title: 'Vấn đề: Con người nhớ "shopee.vn", máy tính chỉ hiểu IP!',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Mạng Internet định tuyến bằng số IP (`143.92.73.10`), nhưng con người không thể nhớ hàng trăm dãy số. Trình duyệt cần một hệ thống dịch tên miền ra IP — đó là `DNS`.',
      visibleNodes: ['browser'],
      highlight: ['browser'],
      packets: [],
      metrics: { 'Tên miền': 'shopee.vn', 'IP hiện có': '???' },
    },
    {
      title: 'Kiểm tra Cache gần nhất (Trình duyệt & Windows)',
      shortTitle: 'Cache cục bộ',
      phase: 'setup',
      body: 'Trước khi gửi gói tin ra mạng, trình duyệt kiểm tra bộ nhớ đệm (cache) của chính nó, rồi tới cache của Windows và file `hosts`. Ở lần truy cập đầu tiên, cả hai đều trống (Cache MISS).',
      visibleNodes: ['browser', 'resolver'],
      highlight: ['browser'],
      packets: [{ from: 'browser', to: 'resolver', type: 'dns', label: 'shopee.vn là IP nào?' }],
      metrics: { 'Cache cục bộ': 'MISS', 'Thời gian': '+5 ms' },
    },
    {
      title: 'Resolver hỏi Root Server (.)',
      shortTitle: 'Hỏi Root',
      phase: 'solution',
      body: 'Máy chủ `Resolver` (như DNS của nhà mạng hoặc `1.1.1.1`) thay mặt bạn đi hỏi **Root Server**. Root không biết IP của `shopee.vn`, nhưng nó biết ai quản lý đuôi `.vn`.',
      visibleNodes: ['browser', 'resolver', 'root'],
      highlight: ['root'],
      packets: [
        { from: 'resolver', to: 'root', type: 'dns', label: 'shopee.vn?' },
        { from: 'root', to: 'resolver', type: 'response', label: 'Hãy hỏi TLD .vn' },
      ],
      metrics: { 'Tổng thời gian': '~23 ms', 'IP hiện có': 'Chưa có' },
    },
    {
      title: 'Resolver hỏi TLD Server (.vn)',
      shortTitle: 'Hỏi TLD .vn',
      phase: 'solution',
      body: 'Resolver tiếp tục hỏi máy chủ TLD `.vn` (do VNNIC vận hành tại Việt Nam). TLD `.vn` trả lời: "Hãy hỏi máy chủ quản trị `ns1.shopee.vn`".',
      visibleNodes: ['browser', 'resolver', 'root', 'tld'],
      highlight: ['tld'],
      packets: [
        { from: 'resolver', to: 'tld', type: 'dns', label: 'shopee.vn?' },
        { from: 'tld', to: 'resolver', type: 'response', label: 'Hỏi ns1.shopee.vn' },
      ],
      metrics: { 'Tổng thời gian': '~43 ms', 'Bước': 'TLD → NS' },
    },
    {
      title: 'Resolver hỏi Authoritative Name Server → Ra IP!',
      shortTitle: 'Ra địa chỉ IP',
      phase: 'solution',
      body: 'Cuối cùng, `ns1.shopee.vn` (nơi chủ sở hữu tên miền trực tiếp cấu hình bản ghi) trả về đáp án chính xác: **bản ghi A = `143.92.73.10`** kèm `TTL = 300 giây`.',
      visibleNodes: ['browser', 'resolver', 'root', 'tld', 'auth'],
      highlight: ['auth'],
      packets: [
        { from: 'resolver', to: 'auth', type: 'dns', label: 'Bản ghi A shopee.vn?' },
        { from: 'auth', to: 'resolver', type: 'response', label: '143.92.73.10 (TTL=300s)' },
      ],
      metrics: { 'Tổng thời gian': '~62 ms', 'IP tìm được': '143.92.73.10' },
    },
    {
      title: 'Trả IP về trình duyệt và lưu Cache theo TTL',
      shortTitle: 'Lưu Cache',
      phase: 'solution',
      body: 'Resolver trả `143.92.73.10` về trình duyệt và **lưu nhớ tạm trong 300 giây** (`TTL`). Trình duyệt cũng lưu lại để lát nữa bấm sang trang khác không phải hỏi lại.',
      visibleNodes: ['browser', 'resolver', 'auth'],
      highlight: ['browser', 'resolver'],
      packets: [{ from: 'resolver', to: 'browser', type: 'response', label: '143.92.73.10' }],
      metrics: { 'Tổng lần 1': '~64 ms', 'TTL': '300 giây' },
    },
    {
      title: 'Lần truy cập thứ 2: lấy ngay từ Cache trong 1 ms!',
      shortTitle: 'Cache HIT',
      phase: 'solution',
      body: '5 giây sau bạn mở thêm 1 tab Shopee khác: trình duyệt thấy ngay `shopee.vn → 143.92.73.10` trong cache, không cần đi hỏi Root/TLD/NS nữa!',
      visibleNodes: ['browser'],
      highlight: ['browser'],
      packets: [],
      metrics: { 'Lần 2': '1 ms ⚡', 'Tốc độ tăng': '64× nhanh hơn' },
      callouts: [
        {
          kind: 'changed',
          text: 'Nhờ cơ chế cache phân tầng + TTL, hệ thống DNS chịu được hàng trăm tỷ lượt truy vấn mỗi ngày mà không bị sập.',
        },
      ],
    },
    {
      title: 'Các loại bản ghi DNS cần biết',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Ngoài bản ghi **A** (ra IPv4), DNS còn có **AAAA** (ra IPv6), **CNAME** (trỏ sang tên miền khác), **MX** (chỉ định máy chủ nhận email) và **TXT** (xác minh chủ sở hữu tên miền, chống spam email).',
      visibleNodes: ['browser', 'resolver', 'root', 'tld', 'auth'],
      packets: [
        { from: 'browser', to: 'resolver', type: 'dns', label: 'A / AAAA / CNAME / MX / TXT' },
        { from: 'resolver', to: 'browser', type: 'response', label: 'Kết quả bản ghi' },
      ],
      metrics: { 'Cổng mặc định': 'UDP/53', 'Bảo mật mới': 'DoH / DoT' },
    },
  ],
  theory: {
    intro:
      'DNS (Domain Name System) là một trong những thiết kế thông minh nhất của Internet. Nếu bạn chưa từng nghe về `Root Server`, `TLD`, `Authoritative NS` hay `TTL`, hãy đọc câu chuyện **"tìm số điện thoại qua tổng đài 1080"** dưới đây — bảo đảm bạn nhớ ngay lập tức!',
    beginnerAnalogy: {
      headline: 'DNS giống như tìm số điện thoại của một cửa hàng bằng Danh bạ + Tổng đài 1080!',
      story:
        'Bạn muốn gọi cho **Shopee**, nhưng bạn chỉ nhớ cái tên `shopee.vn` chứ làm sao nhớ nổi dãy số điện thoại `143.92.73.10`!\n1. **Nhìn danh bạ trên điện thoại mình trước (`Browser/OS Cache`):** Nếu 5 phút trước bạn vừa gọi Shopee, số vẫn còn lưu sẵn trong máy → bấm gọi luôn trong **1 mili-giây**!\n2. **Không có trong máy? Gọi cho Tổng đài 1080 (`ISP Resolver`):** Bạn nhờ chị tổng đài tìm giúp số của `shopee.vn` rồi ngồi chờ.\n3. **Chị tổng đài 1080 tự đi hỏi 3 cấp (nếu chị ấy cũng chưa nhớ):**\n   - Hỏi **Bản đồ Thế giới** (`Root .`): *"Tôi không biết Shopee, nhưng đuôi `.vn` là của Việt Nam — gọi Sở Thông tin Việt Nam mà hỏi!"*\n   - Hỏi **Sở Thông tin Việt Nam** (`TLD .vn`): *"Tôi biết công ty Shopee đăng ký lễ tân ở số `ns1.shopee.vn` — gọi thẳng sang đó!"*\n   - Hỏi **Lễ tân công ty Shopee** (`Authoritative NS`): *"À, số chính thức hôm nay là `143.92.73.10`, nhưng nhớ là số này chỉ có hiệu lực giữ tạm 5 phút (`TTL = 300 giây`) thôi nhé, lỡ lát nữa công ty tôi đổi trụ sở!"*\n4. Chị tổng đài ghi số đó lên giấy nhớ (hẹn giờ 5 phút sẽ xé bỏ) rồi đọc lại cho bạn!',
      mapping: [
        {
          realLife: 'Danh bạ & lịch sử cuộc gọi ngay trên điện thoại bạn',
          techConcept: 'Browser / OS DNS Cache',
          meaning: 'Nơi kiểm tra đầu tiên; tìm thấy ở đây gọi là Cache HIT, nhanh gần như tức thì (~1 ms).',
        },
        {
          realLife: 'Chị tổng đài 1080 thay bạn đi hỏi khắp nơi',
          techConcept: '`Resolver` (`1.1.1.1` / `8.8.8.8` / ISP)',
          meaning: 'Máy chủ DNS trung gian đi hỏi lần lượt 3 cấp rồi trả về đúng 1 địa chỉ IP cuối cùng cho máy bạn.',
        },
        {
          realLife: 'Thế giới → Quốc gia (.vn) → Lễ tân công ty (ns1.shopee.vn)',
          techConcept: 'Root (.) → TLD (.vn) → Authoritative NS',
          meaning: '3 tầng phân cấp giúp không một máy chủ nào bị quá tải khi chứa hàng trăm triệu tên miền.',
        },
        {
          realLife: 'Hạn sử dụng ghi trên tờ giấy nhớ ("sau 5 phút phải xé bỏ")',
          techConcept: '`TTL` (Time To Live)',
          meaning: 'Số giây bản ghi DNS được phép lưu trong bộ nhớ đệm trước khi bắt buộc phải đi hỏi lại bản mới nhất.',
        },
      ],
    },
    sections: [
      {
        heading: 'Giải thích chậm: Vì sao không lưu hết tên miền thế giới vào 1 cuốn sổ duy nhất?',
        paragraphs: [
          'Hồi những năm 1970 khi cả Internet chỉ có vài trăm máy tính, đúng là người ta dùng **duy nhất 1 file văn bản tên `HOSTS.TXT`** để ghi danh sách `tên → IP`! (Ngày nay máy Windows của bạn vẫn còn di tích file đó ở `C:\\Windows\\System32\\drivers\\etc\\hosts`).',
          'Nhưng khi thế giới phình lên hơn **350 triệu tên miền**, việc cập nhật 1 file duy nhất cho hàng tỷ máy tính mỗi giây là bất khả thi. Do đó **DNS phân cấp** ra đời: mỗi cấp chỉ cần biết cấp ngay bên dưới mình (Root chỉ cần biết vài trăm đuôi `.com`, `.vn`, `.org`; còn ai muốn đổi IP của `shopee.vn` thì chỉ cần tự sửa ở đúng lễ tân `ns1.shopee.vn` của riêng mình mà không phải xin phép ai!).',
        ],
      },
      {
        heading: 'Bảng các bản ghi DNS phổ biến nhất',
        paragraphs: ['Khi mua một tên miền (ví dụ `cuahangcuaban.vn`), bạn sẽ làm việc hằng ngày với 6 loại bản ghi sau:'],
        table: {
          headers: ['Loại', 'Tác dụng', 'Ví dụ'],
          rows: [
            ['`A`', 'Trỏ tên miền về địa chỉ IPv4', '`shop.vn → 103.1.2.3`'],
            ['`AAAA`', 'Trỏ tên miền về địa chỉ IPv6', '`shop.vn → 2404:6800::1`'],
            ['`CNAME`', 'Bí danh — trỏ tên miền này sang tên miền khác', '`www.shop.vn → shop.vercel.app`'],
            ['`MX`', 'Chỉ định máy chủ nhận email cho tên miền', '`shop.vn → aspmx.l.google.com`'],
            ['`TXT`', 'Lưu chuỗi văn bản tự do (xác minh Google, SPF/DKIM)', '`v=spf1 include:_spf.google.com ~all`'],
            ['`NS`', 'Chỉ định máy chủ DNS nào có thẩm quyền quản lý tên miền', '`ns1.cloudflare.com`'],
          ],
        },
      },
      {
        heading: 'DNS dùng UDP hay TCP? Và DoH/DoT là gì?',
        paragraphs: [
          'Mặc định DNS dùng **UDP cổng 53** vì mỗi truy vấn rất nhỏ và cần siêu nhanh (không tốn 1 RTT bắt tay TCP). Khi gói trả lời quá lớn (> 512 byte) hoặc đồng bộ vùng (zone transfer), DNS tự chuyển sang TCP cổng 53.',
          'Vì DNS truyền thống **không mã hóa** (nhà mạng có thể thấy bạn đang tra cứu trang web nào), trình duyệt hiện đại hỗ trợ **DoH (DNS over HTTPS)** và **DoT (DNS over TLS)** để mã hóa truy vấn DNS.',
        ],
      },
      {
        heading: 'Luồng phân giải đệ quy (Recursive) vs lặp (Iterative)',
        paragraphs: [
          'Nhiều người nhầm rằng máy tính của bạn tự đi hỏi Root, TLD rồi Authoritative. Thực tế có 2 kiểu truy vấn khác nhau diễn ra cùng lúc:',
        ],
        code: {
          language: 'text',
          caption: 'Client hỏi Recursive (1 lần), còn ISP Resolver đi hỏi Iterative (nhiều chặng)',
          content: `[Trình duyệt] ──(1. Recursive: "Tìm IP shopee.vn")──► [ISP Resolver]
                                                            │
                        ┌──(2. Iterative: "shopee.vn?")─────┤
                        ▼                                   │
                  [Root Server (.)] ──("Hỏi .vn")──────────►┤
                        ┌──(3. Iterative: "shopee.vn?")─────┤
                        ▼                                   │
                  [TLD Server (.vn)] ──("Hỏi ns1.shopee")──►┤
                        ┌──(4. Iterative: "A shopee.vn?")───┤
                        ▼                                   │
                  [ns1.shopee.vn] ──("143.92.73.10, 300s")─►┤
                                                            │
[Trình duyệt] ◄──(5. Trả IP cuối cùng + lưu cache 300s)─────┘`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Negative Caching (Cache cả lỗi "Không tìm thấy tên miền")',
        scenario: 'Bạn trỏ tên miền mới nhưng lỡ gõ nhầm và mở thử trước khi tạo bản ghi A → Resolver nhận `NXDOMAIN`. Sau đó bạn tạo bản ghi A đúng nhưng máy bạn vẫn báo lỗi không vào được suốt 15 phút!',
        impact: 'Trễ tiến độ ra mắt sản phẩm hoặc gây hoang mang rằng cấu hình DNS bị sai.',
        mitigation: 'Resolver cache cả phản hồi lỗi `NXDOMAIN` theo thông số `SOA Minimum TTL`. Chạy `ipconfig /flushdns` hoặc kiểm tra trực tiếp bằng `nslookup shop.vn 1.1.1.1`.',
      },
      {
        title: 'Không được đặt CNAME ở tên miền gốc (Zone Apex — ví dụ shopee.vn)',
        scenario: 'Chủ shop muốn trỏ trực tiếp `myshop.vn` (không có `www.`) bằng bản ghi `CNAME` sang `myshop.vercel.app`.',
        impact: 'Theo RFC 1034, bản ghi `CNAME` không được tồn tại cùng các bản ghi khác (như `NS`, `MX` cho email) ở cùng một tên miền gốc — làm hỏng toàn bộ hệ thống nhận email công ty!',
        mitigation: 'Dùng bản ghi `A` cho tên miền gốc, hoặc dùng tính năng `ALIAS` / `ANAME` / CNAME Flattening (Cloudflare hỗ trợ sẵn).',
      },
      {
        title: 'DNS Cache Poisoning & DNS Hijacking ở Wi-Fi công cộng',
        scenario: 'Router Wi-Fi quán cà phê bị hacker cấu hình lại DNS Resolver độc hại, trả IP giả cho `vietcombank.com.vn`.',
        impact: 'Người dùng bị lái sang trang giả mạo (nếu bỏ qua cảnh báo HTTPS hoặc trang dùng HTTP thường).',
        mitigation: 'Bật **DNS over HTTPS (DoH)** trên trình duyệt/OS và không bao giờ bấm "Tiếp tục truy cập không an toàn" khi chứng chỉ HTTPS báo lỗi.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Chuyển đổi server (Migration) sang IP mới',
        junior: 'Để TTL mặc định 86.400s (24 giờ), tới giờ G đổi bản ghi A rồi tắt luôn server cũ → mất một nửa khách hàng suốt cả ngày hôm sau.',
        senior: 'Hạ TTL xuống 60s trước 48 giờ; tới giờ G đổi bản ghi A; giữ cả server cũ lẫn mới chạy song song cho tới khi log truy cập server cũ về 0 mới tắt.',
      },
      {
        topic: 'Kiểm tra sự cố tên miền',
        junior: 'Chỉ F5 trên trình duyệt rồi kết luận "DNS chưa cập nhật".',
        senior: 'Dùng `nslookup tenmien.vn 8.8.8.8` và `nslookup tenmien.vn <authoritative-ns>` để tách bạch ngay: lỗi do Authoritative NS cấu hình sai hay chỉ do cache cục bộ chưa hết TTL.',
      },
    ],
    myths: [
      {
        myth: 'Đổi bản ghi DNS xong phải chờ "lan truyền" (propagate) ra khắp thế giới.',
        truth:
          'Không có quá trình "đẩy file đi khắp thế giới" nào cả! Bạn phải chờ đơn giản vì các `Resolver` cũ vẫn đang giữ **cache** của IP cũ cho đến khi hết thời gian `TTL`. Muốn đổi IP nhanh, kỹ sư thường hạ TTL xuống 60 giây từ hôm trước.',
      },
    ],
    references: [
      { label: 'RFC 1034 — Domain Names Concepts and Facilities', url: 'https://datatracker.ietf.org/doc/html/rfc1034' },
      { label: 'Cloudflare Learning — What is DNS?', url: 'https://www.cloudflare.com/learning/dns/what-is-dns/' },
    ],
  },
  realWorld: [
    {
      app: 'Mua tên miền .vn & trỏ về Vercel',
      tag: 'Cấu hình thực tế',
      title: 'Cách biến website localhost thành tên miền riêng của bạn',
      story:
        'Khi bạn mua tên miền `myshop.vn` và deploy web lên Vercel, bạn vào bảng quản trị DNS tạo bản ghi `A` (hoặc `CNAME` cho `www`) trỏ tới IP của Vercel. Chỉ vài phút sau khi cache hết TTL, bất kỳ ai trên thế giới gõ `myshop.vn` đều vào đúng web của bạn.',
      takeaway: 'DNS là cầu nối tách biệt tên thương hiệu dễ nhớ khỏi hạ tầng server có thể thay đổi bất cứ lúc nào.',
    },
    {
      app: 'Sự cố Facebook sập toàn cầu (10/2021)',
      tag: 'Case lịch sử',
      title: 'Khi thế giới không còn tìm thấy đường tới máy chủ DNS',
      story:
        'Năm 2021, Facebook gặp lỗi cấu hình định tuyến khiến các máy chủ Authoritative DNS của họ biến mất khỏi Internet. Dù máy chủ web vẫn còn đó, hàng tỷ người không thể phân giải được `facebook.com` ra IP nên toàn bộ hệ sinh thái Facebook, Instagram, WhatsApp tê liệt suốt 6 tiếng.',
      takeaway: 'DNS là hạ tầng sống còn — DNS lỗi thì website như biến mất khỏi bản đồ.',
    },
  ],
  lab: {
    summary: 'Thử nghiệm mô phỏng DNS Cache ngay phía trên, sau đó dùng `nslookup` và `ipconfig` trên Windows để tra cứu DNS thật.',
    tools: ['PowerShell', 'nslookup', 'ipconfig'],
    steps: [
      {
        title: 'Tra cứu bản ghi A của shopee.vn',
        instruction: 'Chạy `nslookup` để xem máy chủ DNS mặc định nhà bạn trả về địa chỉ IP nào cho `shopee.vn`.',
        command: 'nslookup shopee.vn',
        expectedOutput: 'Server: ...\nName: shopee.vn\nAddresses: 143.92.x.x ...',
      },
      {
        title: 'Tra cứu bản ghi MX (email) và TXT của gmail.com / google.com',
        instruction: 'Dùng cờ `-type=MX` và `-type=TXT` để thấy DNS lưu nhiều hơn chỉ địa chỉ IP.',
        command: 'nslookup -type=MX gmail.com; nslookup -type=TXT google.com',
        expectedOutput: 'gmail.com MX preference = 5, mail exchanger = gmail-smtp-in.l.google.com\n"v=spf1 include:_spf.google.com ~all"',
      },
      {
        title: 'Xem và xóa DNS cache của Windows',
        instruction: 'Xem vài mục trong DNS cache hiện tại của máy bạn, sau đó thử xóa sạch bằng `/flushdns`.',
        command: 'ipconfig /displaydns | Select-Object -First 20',
        tip: 'Khi đổi cấu hình tên miền mà máy vẫn vào trang cũ, chạy `ipconfig /flushdns` là cách làm mới cache ngay lập tức.',
      },
    ],
    reflectionQuestions: [
      'Tại sao một tên miền lớn như `google.com` hay `shopee.vn` lại trả về nhiều địa chỉ IP cùng lúc khi chạy `nslookup`?',
      'Nếu bạn truy cập được một website bằng địa chỉ IP nhưng không truy cập được bằng tên miền, bạn sẽ kiểm tra điều gì đầu tiên?',
    ],
  },
  quiz: [
    {
      id: 'm1-05-q1',
      kind: 'single',
      prompt: 'Thứ tự phân cấp tra cứu DNS khi Cache bị MISS là gì?',
      options: [
        'Authoritative → TLD → Root',
        'Root (.) → TLD (.vn/.com) → Authoritative NS',
        'TLD → Browser → Root',
        'HTTP → TCP → Root',
      ],
      correctIndex: 1,
      explanation: 'Resolver luôn đi từ trên xuống dưới: Root chỉ sang TLD, TLD chỉ sang Authoritative NS quản lý tên miền đó.',
    },
    {
      id: 'm1-05-q2',
      kind: 'single',
      prompt: 'Bản ghi `MX` trong DNS dùng để làm gì?',
      options: [
        'Trỏ tên miền về địa chỉ IPv6',
        'Chỉ định máy chủ nhận email cho tên miền đó',
        'Tăng tốc độ tải ảnh',
        'Lưu mật khẩu quản trị tên miền',
      ],
      correctIndex: 1,
      explanation: 'MX (Mail Exchange) cho các máy chủ gửi mail biết phải chuyển email `@tenmien.vn` tới server nào.',
    },
    {
      id: 'm1-05-q3',
      kind: 'single',
      prompt: 'Giá trị `TTL = 300` trên một bản ghi DNS có ý nghĩa gì?',
      options: [
        'Tên miền sẽ hết hạn sau 300 ngày',
        'Resolver và Client được phép lưu nhớ kết quả trong cache tối đa 300 giây',
        'Tối đa 300 người truy cập cùng lúc',
        'Độ trễ mạng là 300 ms',
      ],
      correctIndex: 1,
      explanation: 'TTL (Time To Live) tính bằng giây, quy định tuổi thọ của bản ghi trong bộ nhớ đệm DNS.',
    },
    {
      id: 'm1-05-q4',
      kind: 'incident',
      context: 'Người dùng báo không vào được web công ty (`portal.congty.vn`) với lỗi `DNS_PROBE_FINISHED_NXDOMAIN`. Tuy nhiên khi bạn thử gõ trực tiếp IP máy chủ vào trình duyệt thì trang vẫn phản hồi.',
      prompt: 'Vấn đề đang nằm ở đâu?',
      options: [
        'Database của công ty bị sập',
        'Lỗi phân giải DNS (tên miền chưa có bản ghi A, bị xóa nhầm, hoặc hết hạn tên miền)',
        'Cổng 443 của server bị đóng',
        'Trình duyệt người dùng bị lỗi RAM',
      ],
      correctIndex: 1,
      explanation: '`NXDOMAIN` (Non-Existent Domain) báo rằng hệ thống DNS không tìm thấy tên miền đó, trong khi server ở địa chỉ IP vẫn sống bình thường.',
    },
    {
      id: 'm1-05-q5',
      kind: 'single',
      prompt: 'Lệnh nào trên Windows dùng để xóa sạch bộ nhớ đệm DNS cục bộ?',
      options: ['ipconfig /flushdns', 'ping /clear', 'tracert /reset', 'netstat /clean'],
      correctIndex: 0,
      explanation: '`ipconfig /flushdns` xóa toàn bộ DNS cache của Windows để lần truy cập sau tra cứu mới hoàn toàn.',
    },
  ],
  interview: [
    {
      question: 'Nếu công ty sắp chuyển website sang một máy chủ có IP mới và muốn giảm tối đa thời gian gián đoạn (downtime), bạn cần làm gì với DNS trước khi chuyển?',
      answer:
        'Hạ `TTL` của bản ghi A xuống mức thấp (ví dụ 60 giây) trước thời điểm chuyển ít nhất bằng thời gian TTL cũ (ví dụ trước 24 giờ). Khi tới giờ chuyển, đổi bản ghi A sang IP mới → trong vòng 1 phút hầu hết người dùng sẽ tự động trỏ sang server mới.',
    },
  ],
  deliverable: {
    title: 'Kế hoạch chuyển đổi DNS không gián đoạn (Zero-Downtime DNS Migration)',
    brief: `Bối cảnh: Website \`shopx.vn\` đang trỏ bản ghi \`A\` về server cũ \`103.1.1.1\` với \`TTL = 86400\` (24 giờ). Công ty cũng đang dùng Google Workspace để nhận email \`@shopx.vn\` (có sẵn bản ghi \`MX\`).
Thứ 7 lúc 22:00 công ty cần chuyển web sang server mới \`103.2.2.2\` mà KHÔNG làm gián đoạn khách hàng và KHÔNG làm mất email.
Hãy lập checklist chi tiết theo mốc thời gian (Trước 48h · Trước 1h · Đúng 22:00 · Sau chuyển đổi).`,
    rubric: [
      '30% Hạ TTL xuống 60s sớm hơn ít nhất 24h (bằng TTL cũ) trước giờ chuyển',
      '25% Tuyệt đối giữ nguyên bản ghi MX/TXT email, không dùng CNAME đè lên Zone Apex',
      '25% Giữ server cũ chạy song song (hoặc proxy tạm sang server mới) để đón traffic từ các ISP phớt lờ TTL',
      '20% Có bước kiểm chứng bằng nslookup/curl và nâng lại TTL sau khi ổn định',
    ],
    sampleSolution: `- **Thứ 5 (trước 48h):** Hạ \`TTL\` bản ghi \`A\` của \`shopx.vn\` và \`www.shopx.vn\` từ \`86400\` xuống \`60\` giây. Kiểm tra và sao lưu toàn bộ bản ghi \`MX\`, \`TXT\` (SPF/DKIM) hiện tại để chắc chắn không đụng vào.
- **Thứ 7 21:00 (trước 1h):** Kiểm thử server mới \`103.2.2.2\` bằng \`curl.exe --resolve shopx.vn:443:103.2.2.2 https://shopx.vn\` (chắc chắn web + SSL chứng chỉ hoạt động tốt).
- **Thứ 7 22:00 (giờ G):** Cập nhật bản ghi \`A\` sang \`103.2.2.2\`. Không xóa hay đổi \`MX\`/\`TXT\`.
- **22:05 – Chủ nhật:** Kiểm tra bằng \`nslookup shopx.vn 1.1.1.1\` và \`8.8.8.8\`. Giữ server cũ bật thêm 24h (hoặc cấu hình Nginx trên server cũ proxy sang \`103.2.2.2\`) để xử lý ngoại lệ các Resolver phớt lờ TTL.
- **Thứ 2 (khi ổn định):** Tăng lại \`TTL\` lên \`300–3600\` giây để tiết kiệm truy vấn DNS và tăng tốc cache HIT.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao ta không đặt TTL = 1 giây cho mọi tên miền để lúc nào đổi IP cũng có hiệu lực tức thì?',
      expectedPoints: 'TTL quá thấp làm mất tác dụng của DNS Cache: mỗi lần người dùng tải trang đều phải đi hỏi lại Authoritative NS → tăng độ trễ (thêm 50–100 ms), tăng gấp hàng trăm lần chi phí truy vấn DNS (AWS Route53 tính tiền theo triệu query), và khiến Authoritative NS dễ bị quá tải.',
    },
    {
      role: 'Security Lead',
      question: 'Một nhân viên dùng Wi-Fi công cộng bị DNS Hijacking lái `nganhang.vn` sang IP của hacker. Tại sao HTTPS vẫn cứu được người dùng (nếu họ không tự bấm bỏ qua cảnh báo)?',
      expectedPoints: 'Vì hacker không có Private Key khớp với chứng chỉ số hợp lệ cho tên miền `nganhang.vn` do CA cấp. Khi trình duyệt bắt tay TLS, kiểm tra chứng chỉ sẽ thất bại ngay lập tức và chặn kết nối với màn hình cảnh báo đỏ.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Đội hạ tầng vừa đổi bản ghi A sang server mới 2 tiếng trước (TTL = 60s), nhưng vẫn còn 3% lượng traffic đổ về server cũ. Tại sao?',
      expectedPoints: 'Một số ISP/proxy cũ cố tình bỏ qua TTL thấp và tự ép cache tối thiểu 1–24 giờ; ngoài ra một số app mobile hoặc JVM/Node.js cũ giữ DNS cache trong RAM hoặc giữ kết nối TCP Keep-Alive cũ chưa đóng.',
    },
  ],
};

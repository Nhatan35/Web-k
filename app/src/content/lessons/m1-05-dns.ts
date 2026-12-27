import type { Lesson } from '../../types';

export const m1_05_dns: Lesson = {
  slug: 'm1-05-dns',
  module: 1,
  order: 5,
  code: '1.5',
  title: 'DNS — từ tên miền ra IP',
  subtitle: 'Danh bạ phân tán lớn nhất hành tinh: cách "shopee.vn" biến thành "143.92.73.10" qua 3 tầng phân cấp, cơ chế TTL, 6 loại bản ghi và bảo mật DoH.',
  minutes: 20,
  level: 'intermediate',
  simulator: 'dns-resolver',
  practicalGoal: {
    goal: 'Giúp bạn hiểu tận gốc cơ chế phân giải tên miền 3 tầng, cache theo TTL và 6 loại bản ghi DNS cốt lõi để tự trỏ tên miền về server/Vercel, chuyển đổi hạ tầng không downtime và khoanh vùng lỗi tên miền bằng nslookup trong 1 phút.',
    applications: [
      {
        situation: 'Mua tên miền `.vn` / `.com` và trỏ về website deploy trên Vercel, Cloudflare hay VPS',
        howYouUseIt: 'Biết chính xác khi nào tạo bản ghi `A`, `AAAA`, `CNAME`, `TXT` xác minh và tránh tuyệt đối lỗi đặt `CNAME` lên tên miền gốc (Zone Apex) làm hỏng email công ty.',
      },
      {
        situation: 'Chuyển website sang máy chủ có IP mới mà không làm gián đoạn khách hàng',
        howYouUseIt: 'Chủ động hạ `TTL` xuống `60s` trước 24–48 giờ để khi tới giờ G đổi bản ghi `A`, gần như toàn bộ người dùng chuyển sang IP mới chỉ trong 1 phút.',
      },
      {
        situation: 'Khách hàng báo lỗi `DNS_PROBE_FINISHED_NXDOMAIN` hoặc sau khi đổi IP mà máy vẫn vào web cũ',
        howYouUseIt: 'Dùng `nslookup tenmien.vn 1.1.1.1` để kiểm tra chéo với DNS toàn cầu và chạy `ipconfig /flushdns` để xóa sạch bộ nhớ đệm DNS cũ trên Windows.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend / Fullstack', 'DevOps / SRE', 'IT Support'],
  },
  outcomes: [
    'Mô tả chính xác luồng phân giải DNS từ Browser/OS Cache → Recursive Resolver → Root (.) → TLD (.vn) → Authoritative NS',
    'Giải thích cơ chế lưu đệm phân tầng theo `TTL` và lý do không tồn tại quá trình "đẩy DNS đi khắp thế giới"',
    'Phân biệt và sử dụng đúng 6 loại bản ghi DNS cốt lõi: `A`, `AAAA`, `CNAME`, `MX`, `TXT`, `NS`',
    'Thành thạo các lệnh Windows `nslookup`, `ipconfig /displaydns` và `ipconfig /flushdns` để chẩn đoán sự cố DNS thật',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'Hỏi shopee.vn', x: 110, y: 230 },
    { id: 'resolver', kind: 'dns', label: 'ISP Resolver', sublabel: '1.1.1.1 / 8.8.8.8', x: 370, y: 230 },
    { id: 'root', kind: 'dns', label: 'Root Server (.)', sublabel: '13 cụm toàn cầu', x: 760, y: 95 },
    { id: 'tld', kind: 'dns', label: 'TLD Server (.vn)', sublabel: 'VNNIC quản lý', x: 760, y: 230 },
    { id: 'auth', kind: 'server', label: 'Authoritative NS', sublabel: 'ns1.shopee.vn', x: 760, y: 365 },
  ],
  edges: [
    { from: 'browser', to: 'resolver', label: 'UDP/53' },
    { from: 'resolver', to: 'root', label: '1. Hỏi Root' },
    { from: 'resolver', to: 'tld', label: '2. Hỏi .vn' },
    { from: 'resolver', to: 'auth', label: '3. Hỏi NS gốc' },
  ],
  steps: [
    {
      title: 'Bước 1: Vấn đề — Con người nhớ "shopee.vn", máy tính chỉ hiểu số IP!',
      shortTitle: 'Tên vs số IP',
      phase: 'problem',
      body: 'Các `Router` trên Internet chỉ dẫn đường theo địa chỉ IP (như `143.92.73.10`), nhưng con người không thể thuộc lòng hàng trăm dãy số khó nhớ — chưa kể IP của máy chủ còn hay thay đổi khi nâng cấp. Internet cần một "cuốn danh bạ khổng lồ" tự động dịch tên miền sang IP trong vài chục mili-giây — đó chính là **`DNS`**.',
      visibleNodes: ['browser'],
      highlight: ['browser'],
      packets: [],
      metrics: { 'Người dùng gõ': 'shopee.vn', 'IP máy tính cần': '???' },
    },
    {
      title: 'Bước 2: Kiểm tra trí nhớ gần nhất — Browser Cache, OS Cache & file `hosts`',
      shortTitle: 'Cache & hosts',
      phase: 'setup',
      body: 'Trước khi gửi bất kỳ gói tin nào ra Wi-Fi, trình duyệt kiểm tra 3 nơi ngay trên máy bạn theo thứ tự: **Browser DNS Cache** → **Windows DNS Cache** → file **`hosts`** cục bộ (`C:\\Windows\\System32\\drivers\\etc\\hosts`). Ở lần truy cập đầu tiên, cả 3 đều trống (**Cache MISS**) nên máy bạn phải hỏi ra ngoài.',
      visibleNodes: ['browser', 'resolver'],
      highlight: ['browser'],
      packets: [{ from: 'browser', to: 'resolver', type: 'dns', label: 'UDP/53: shopee.vn là IP nào?' }],
      metrics: { 'Cache cục bộ': 'MISS', 'Giao thức mặc định': 'UDP cổng 53' },
    },
    {
      title: 'Bước 3: Gửi yêu cầu đệ quy tới Recursive Resolver (`1.1.1.1` / `8.8.8.8` / ISP)',
      shortTitle: 'Hỏi Resolver',
      phase: 'setup',
      body: 'Máy bạn không tự đi vòng quanh thế giới tìm IP mà ủy thác cho **Recursive Resolver** (máy chủ DNS của nhà mạng Viettel/VNPT/FPT, hoặc DNS công cộng như Cloudflare `1.1.1.1`, Google `8.8.8.8`). Nếu Resolver cũng chưa có sẵn trong cache, nó sẽ thay bạn đi gõ cửa lần lượt **3 tầng phân cấp**.',
      visibleNodes: ['browser', 'resolver'],
      highlight: ['resolver'],
      packets: [{ from: 'browser', to: 'resolver', type: 'dns', label: 'Nhờ Resolver tìm giúp!' }],
      metrics: { 'Kiểu hỏi Client': 'Recursive (1 lần)', 'Trạng thái Resolver': 'Cache MISS' },
    },
    {
      title: 'Bước 4: Tầng 1 — Resolver hỏi Root Server (`.`)',
      shortTitle: 'Hỏi Root (.)',
      phase: 'solution',
      body: 'Đầu tiên Resolver hỏi một trong **13 cụm Root Name Server** toàn cầu (thực tế nhân bản thành hơn 1.500 máy chủ Anycast đặt khắp thế giới, kể cả ở Việt Nam). Root không biết IP của `shopee.vn`, nhưng nó nhìn đuôi `.vn` và chỉ đường: *"Hãy sang hỏi máy chủ TLD quản lý đuôi `.vn` nhé!"*',
      visibleNodes: ['browser', 'resolver', 'root'],
      highlight: ['root'],
      packets: [
        { from: 'resolver', to: 'root', type: 'dns', label: 'shopee.vn?' },
        { from: 'root', to: 'resolver', type: 'response', label: 'Hỏi TLD .vn!' },
      ],
      metrics: { 'Tích lũy': '~23 ms', 'Kết quả': 'Địa chỉ TLD .vn' },
    },
    {
      title: 'Bước 5: Tầng 2 — Resolver hỏi TLD Server (`.vn`) của VNNIC',
      shortTitle: 'Hỏi TLD (.vn)',
      phase: 'solution',
      body: 'Resolver tiếp tục hỏi máy chủ **TLD (Top-Level Domain)** quản lý toàn bộ tên miền quốc gia `.vn` (do Trung tâm Internet Việt Nam VNNIC vận hành). TLD `.vn` không giữ IP máy chủ web, nhưng nó có sổ đăng ký cho biết: *"Chủ sở hữu `shopee.vn` ủy quyền quản trị tại máy chủ **`ns1.shopee.vn`** — sang đó mà hỏi!"*',
      visibleNodes: ['browser', 'resolver', 'root', 'tld'],
      highlight: ['tld'],
      packets: [
        { from: 'resolver', to: 'tld', type: 'dns', label: 'shopee.vn?' },
        { from: 'tld', to: 'resolver', type: 'response', label: 'Hỏi ns1.shopee.vn!' },
      ],
      metrics: { 'Tích lũy': '~43 ms', 'Kết quả': 'Bản ghi NS gốc' },
    },
    {
      title: 'Bước 6: Tầng 3 — Authoritative Name Server trả về IP chính thức + `TTL`!',
      shortTitle: 'Ra IP & TTL',
      phase: 'solution',
      body: 'Cuối cùng, Resolver hỏi **`ns1.shopee.vn`** (**Authoritative Name Server** — nơi kỹ sư Shopee trực tiếp cấu hình bản ghi). Nó trả về câu trả lời có thẩm quyền cao nhất: **Bản ghi `A` = `143.92.73.10`** kèm hạn sử dụng **`TTL = 300 giây`**. Resolver lưu ngay kết quả này vào RAM của nó rồi trả về cho trình duyệt!',
      visibleNodes: ['browser', 'resolver', 'root', 'tld', 'auth'],
      highlight: ['auth'],
      packets: [
        { from: 'resolver', to: 'auth', type: 'dns', label: 'Bản ghi A shopee.vn?' },
        { from: 'auth', to: 'resolver', type: 'response', label: '143.92.73.10 (TTL=300s)' },
        { from: 'resolver', to: 'browser', type: 'response', label: '143.92.73.10 ✓' },
      ],
      metrics: { 'Tổng lần 1': '~64 ms', 'TTL lưu đệm': '300 giây' },
      callouts: [
        {
          kind: 'key',
          text: '**`TTL` (Time To Live)** là số giây bản ghi DNS được phép lưu nhớ trong Cache. Hết 300 giây, Cache tự xóa và Resolver sẽ đi hỏi lại bản mới nhất.',
        },
      ],
    },
    {
      title: 'Bước 7: Lần truy cập thứ 2 — Cache HIT trong đúng 1 ms!',
      shortTitle: 'Cache HIT 1ms',
      phase: 'solution',
      body: 'Chỉ 5 giây sau, bạn mở thêm 1 tab Shopee khác (hoặc hàng xóm chung nhà mạng truy cập `shopee.vn`): kết quả đã nằm sẵn trong Cache của máy bạn (và của Resolver) nên trả về gần như tức thì trong **`~1 ms`** — nhanh gấp 60 lần mà không làm phiền Root hay TLD!',
      visibleNodes: ['browser'],
      highlight: ['browser'],
      packets: [],
      metrics: { 'Lần truy cập 2': '1 ms ⚡', 'Tăng tốc': '~64× nhanh hơn' },
      callouts: [
        {
          kind: 'changed',
          text: 'Nhờ kiến trúc **phân cấp 3 tầng + Cache theo TTL**, DNS gánh được hàng trăm tỷ truy vấn mỗi ngày trên toàn cầu mà không bao giờ quá tải!',
        },
      ],
    },
    {
      title: 'Bước 8: 6 loại bản ghi DNS mà kỹ sư dùng hằng ngày',
      shortTitle: 'Bản ghi DNS',
      phase: 'setup',
      body: 'DNS không chỉ trả về IPv4! Trong trang quản trị tên miền có 6 bản ghi quan trọng nhất: **`A`** (trỏ ra IPv4), **`AAAA`** (trỏ ra IPv6), **`CNAME`** (bí danh trỏ sang tên miền khác như `www → shop.vercel.app`), **`MX`** (máy chủ nhận email `@tenmien.vn`), **`TXT`** (xác minh chủ sở hữu, chống giả mạo email SPF/DKIM), và **`NS`** (chỉ định máy chủ DNS có thẩm quyền).',
      visibleNodes: ['browser', 'resolver', 'auth'],
      highlight: ['auth'],
      packets: [
        { from: 'browser', to: 'resolver', type: 'dns', label: 'A / AAAA / CNAME / MX / TXT' },
        { from: 'resolver', to: 'browser', type: 'response', label: 'Trả đúng loại bản ghi' },
      ],
      metrics: { 'Bản ghi IP': 'A (v4) · AAAA (v6)', 'Email & Xác minh': 'MX · TXT' },
      callouts: [
        {
          kind: 'myth',
          title: 'Hiểu nhầm phổ biến',
          text: 'Khi đổi IP DNS, KHÔNG có chuyện "hệ thống đẩy file lan truyền ra khắp thế giới"! Bạn phải chờ đơn giản vì các Resolver khắp nơi đang giữ **Cache cũ** cho tới khi hết hạn `TTL`.',
        },
      ],
    },
    {
      title: 'Bước 9: Bảo mật truy vấn DNS hiện đại (DoH / DoT) & Tổng kết',
      shortTitle: 'DoH & Tóm tắt',
      phase: 'recap',
      body: 'Truy vấn DNS truyền thống qua `UDP/53` **không mã hóa** — bất kỳ Wi-Fi công cộng hay nhà mạng nào cũng thấy bạn đang tra cứu tên miền gì, thậm chí có thể trả IP giả (DNS Hijacking). Trình duyệt hiện đại đã tích hợp **DoH (DNS over HTTPS)** và **DoT (DNS over TLS)** để bọc mã hóa toàn bộ truy vấn DNS. Sang bài 1.6, ta sẽ ghép sạch toàn bộ Module 1 lại thành một bức tranh trọn vẹn!',
      visibleNodes: ['browser', 'resolver', 'root', 'tld', 'auth'],
      packets: [
        { from: 'browser', to: 'resolver', type: 'request', label: 'DoH (HTTPS mã hóa)' },
        { from: 'resolver', to: 'browser', type: 'response', label: 'IP an toàn ✓' },
      ],
      metrics: { 'Truyền thống': 'UDP/53 (rõ chữ)', 'Hiện đại': 'DoH (443) · DoT (853)' },
      callouts: [
        {
          kind: 'good',
          text: 'Thử ngay mô phỏng **DNS Resolver & TTL** ở phía trên và thực hành `nslookup` + `ipconfig /flushdns` ở tab Thực hành!',
        },
      ],
    },
  ],
  theory: {
    intro:
      'DNS (Domain Name System) là một trong những thiết kế phân tán vĩ đại nhất lịch sử khoa học máy tính. Nếu bạn từng bối rối trước các từ `Recursive Resolver`, `Root`, `TLD`, `Authoritative NS`, `TTL` hay `CNAME`, câu chuyện **"tìm số điện thoại qua tổng đài 1080"** dưới đây sẽ giúp bạn hiểu sạch trong 1 phút!',
    beginnerAnalogy: {
      headline: 'DNS giống như tìm số điện thoại của một cửa hàng bằng Danh bạ cá nhân + Tổng đài 1080!',
      story:
        'Bạn muốn gọi cho **Shopee**, nhưng bạn chỉ nhớ cái tên `shopee.vn` chứ không nhớ nổi dãy số `143.92.73.10`!\n1. **Lục danh bạ ngay trên điện thoại mình (`Browser/OS Cache`):** Nếu 5 phút trước bạn vừa gọi Shopee, số vẫn còn lưu sẵn → bấm gọi ngay trong **1 mili-giây**!\n2. **Chưa có? Gọi cho Tổng đài 1080 (`Recursive Resolver`):** Bạn nhờ chị tổng đài tìm hộ số của `shopee.vn` rồi ngồi chờ đúng 1 kết quả.\n3. **Chị tổng đài 1080 tự đi hỏi 3 cấp (nếu chị ấy cũng chưa có trên giấy nhớ):**\n   - Hỏi **Bản đồ Thế giới (`Root .`)**: *"Tôi không biết Shopee, nhưng đuôi `.vn` là của Việt Nam — gọi Sở Thông tin Việt Nam mà hỏi!"*\n   - Hỏi **Sở Thông tin Việt Nam (`TLD .vn`)**: *"Công ty Shopee đăng ký quầy lễ tân ở số `ns1.shopee.vn` — gọi thẳng sang đó!"*\n   - Hỏi **Lễ tân công ty Shopee (`Authoritative NS`)**: *"Số chính thức hôm nay là `143.92.73.10`, nhưng chỉ được giữ giấy nhớ trong 5 phút (`TTL = 300s`) thôi nhé, đề phòng lát nữa công ty tôi chuyển trụ sở!"*\n4. Chị tổng đài dán tờ giấy nhớ hẹn giờ 5 phút rồi đọc lại số chính xác cho bạn!',
      mapping: [
        {
          realLife: 'Danh bạ & lịch sử cuộc gọi ngay trên điện thoại bạn',
          techConcept: 'Browser / OS DNS Cache & file `hosts`',
          meaning: 'Nơi kiểm tra đầu tiên trước khi ra mạng; tìm thấy ở đây gọi là Cache HIT (~1 ms).',
        },
        {
          realLife: 'Chị tổng đài 1080 chạy đi hỏi giúp khắp nơi rồi trả 1 đáp án',
          techConcept: 'Recursive Resolver (`1.1.1.1` / `8.8.8.8` / ISP)',
          meaning: 'Máy chủ DNS trung gian thực hiện các truy vấn lặp (Iterative) và chia sẻ Cache cho hàng triệu khách hàng.',
        },
        {
          realLife: 'Thế giới (`.`) → Quốc gia (`.vn`) → Lễ tân công ty (`ns1.shopee.vn`)',
          techConcept: 'Root → TLD → Authoritative NS',
          meaning: '3 tầng phân cấp giúp phân tán hơn 350 triệu tên miền toàn cầu mà không một máy chủ nào bị quá tải.',
        },
        {
          realLife: 'Hạn sử dụng ghi trên tờ giấy nhớ ("sau 5 phút phải xé bỏ")',
          techConcept: '`TTL` (Time To Live)',
          meaning: 'Thời gian (tính bằng giây) cho phép lưu nhớ bản ghi DNS trước khi bắt buộc phải đi hỏi lại bản gốc.',
        },
        {
          realLife: 'Tờ giấy nhớ ghi rõ địa chỉ nhận thư vs địa chỉ gặp mặt',
          techConcept: 'Các loại bản ghi (`A`, `AAAA`, `CNAME`, `MX`, `TXT`)',
          meaning: 'Tách biệt rạch ròi dịch vụ Web (`A`/`CNAME`) với dịch vụ Email (`MX`) và xác minh bảo mật (`TXT`).',
        },
      ],
    },
    sections: [
      {
        heading: '1. Vì sao không lưu hết tên miền thế giới vào 1 file duy nhất? (Nguyên lý phân cấp)',
        paragraphs: [
          'Thập niên 1970, khi cả mạng ARPANET chỉ có vài trăm máy tính, đúng là người ta dùng **duy nhất 1 file văn bản tên `HOSTS.TXT`** để ghi `tên → IP`! Ngày nay máy Windows của bạn vẫn giữ di tích lịch sử đó ở `C:\\Windows\\System32\\drivers\\etc\\hosts` (và Windows luôn kiểm tra file này TRƯỚC khi hỏi DNS ngoài — kỹ sư hay sửa file `hosts` để test tạm một tên miền trỏ về `127.0.0.1`!).',
          'Khi thế giới vượt mốc **350 triệu tên miền**, việc đồng bộ 1 file duy nhất tới hàng tỷ thiết bị mỗi giây là bất khả thi. Kiến trúc **cây phân cấp DNS** giải quyết triệt để bài toán này bằng cơ chế ủy quyền (**Delegation**): Root chỉ cần quản lý ~1.500 đuôi TLD (`.com`, `.vn`, `.org`...); mỗi TLD chỉ giữ tên máy chủ `NS` của từng chủ sở hữu; còn chủ sở hữu `shopee.vn` toàn quyền sửa hàng trăm bản ghi con (`api.shopee.vn`, `cdn.shopee.vn`) ngay trên `Authoritative NS` của mình mà không cần xin phép ai!',
        ],
      },
      {
        heading: '2. Bảng tra cứu 6 loại bản ghi DNS cốt lõi khi triển khai sản phẩm thật',
        paragraphs: [
          'Khi mua một tên miền (như `myshop.vn`) và đưa sản phẩm lên Internet, bạn sẽ làm việc trực tiếp với 6 loại bản ghi sau:',
        ],
        table: {
          headers: ['Loại bản ghi', 'Tên đầy đủ & Vai trò', 'Ví dụ cấu hình thực tế'],
          rows: [
            ['`A`', 'Address — Trỏ tên miền về địa chỉ **IPv4**', '`myshop.vn → 103.1.2.3`'],
            ['`AAAA`', 'Quad-A — Trỏ tên miền về địa chỉ **IPv6**', '`myshop.vn → 2404:6800:4005::1`'],
            ['`CNAME`', 'Canonical Name — Bí danh trỏ sang **tên miền khác** (cấm đặt ở tên miền gốc Apex!)', '`www.myshop.vn → myshop.vercel.app`'],
            ['`MX`', 'Mail Exchange — Chỉ định máy chủ **nhận email** kèm độ ưu tiên (số nhỏ ưu tiên cao)', '`myshop.vn → 10 aspmx.l.google.com`'],
            ['`TXT`', 'Text — Lưu chuỗi xác minh quyền sở hữu và chống giả mạo email (`SPF`, `DKIM`, `DMARC`)', '`v=spf1 include:_spf.google.com ~all`'],
            ['`NS`', 'Name Server — Chỉ định cụm máy chủ DNS nào có thẩm quyền quản trị toàn bộ tên miền', '`myshop.vn → ns1.cloudflare.com`'],
          ],
        },
      },
      {
        heading: '3. Phân biệt truy vấn Đệ quy (Recursive) vs Lặp (Iterative)',
        paragraphs: [
          'Một điểm cực hay bị hỏi trong phỏng vấn kỹ sư là phân biệt 2 kiểu truy vấn diễn ra đồng thời trong 1 lần tìm tên miền: máy bạn gửi **1 truy vấn đệ quy** (Recursive) đòi câu trả lời cuối cùng từ Resolver; còn bản thân Resolver tự thực hiện **nhiều truy vấn lặp** (Iterative) tới từng cấp Root → TLD → Authoritative:',
        ],
        code: {
          language: 'text',
          caption: 'Luồng Recursive (từ Client) kết hợp Iterative (từ Resolver qua 3 tầng phân cấp)',
          content: `[Trình duyệt] ──(1. Recursive: "Tìm IP shopee.vn giúp tôi")──► [ISP / 1.1.1.1 Resolver]
                                                                      │
                         ┌──(2. Iterative: "shopee.vn?")──────────────┤
                         ▼                                            │
                  [Root Server (.)] ──("Không biết, hỏi .vn")────────►┤
                         ┌──(3. Iterative: "shopee.vn?")──────────────┤
                         ▼                                            │
                  [TLD Server (.vn)] ──("Hỏi ns1.shopee.vn")─────────►┤
                         ┌──(4. Iterative: "A shopee.vn?")────────────┤
                         ▼                                            │
                  [ns1.shopee.vn] ──("143.92.73.10, TTL=300s")───────►┤
                                                                      │
[Trình duyệt] ◄──(5. Trả IP cuối cùng + lưu Cache 300s)───────────────┘`,
        },
      },
      {
        heading: '4. DNS dùng UDP hay TCP? Và vì sao cần DoH / DoT?',
        paragraphs: [
          'Mặc định DNS chạy trên **`UDP` cổng `53`** vì một gói hỏi–đáp DNS cực nhỏ (< 512 bytes) và cần độ trễ thấp nhất có thể (bỏ qua 1 RTT bắt tay TCP). Tuy nhiên, DNS **tự động chuyển sang `TCP` cổng `53`** trong 2 trường hợp: (1) gói trả lời lớn vượt ngưỡng (ví dụ nhiều bản ghi `TXT`/chữ ký `DNSSEC` làm bật cờ `TC — Truncated`), hoặc (2) đồng bộ toàn bộ cơ sở dữ liệu vùng tên miền (`Zone Transfer AXFR`) giữa các máy chủ DNS.',
          'Vì DNS cổ điển truyền dạng văn bản thuần (không mã hóa), bất kỳ ai đứng giữa đường truyền cũng đọc được danh sách tên miền bạn truy cập hoặc giả mạo phản hồi. Các chuẩn bảo mật mới ra đời để bịt lỗ hổng này:',
        ],
        bullets: [
          '**DoH (DNS over HTTPS — cổng `443`):** Bọc gói tin DNS bên trong lưu lượng HTTPS thông thường — vừa mã hóa toàn bộ, vừa khó bị tường lửa chặn riêng lẻ (Chrome, Edge, Firefox đều hỗ trợ sẵn).',
          '**DoT (DNS over TLS — cổng `853`):** Bọc DNS trong đường hầm TLS trên cổng riêng `853` (dễ quản trị cho hệ thống mạng doanh nghiệp).',
          '**DNSSEC:** Dùng chữ ký số mật mã học để xác thực rằng câu trả lời DNS thực sự do Authoritative NS gốc ký, chống tấn công đầu độc Cache (DNS Cache Poisoning).',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Negative Caching — Resolver lưu đệm cả lỗi "Không tìm thấy tên miền" (`NXDOMAIN`)',
        scenario: 'Bạn vừa mua tên miền `newapp.vn`, chưa kịp tạo bản ghi `A` đã vội gõ thử vào trình duyệt → Resolver nhận về `NXDOMAIN`. Hai phút sau bạn tạo xong bản ghi `A` đúng chuẩn nhưng máy bạn vẫn báo lỗi không vào được suốt 15–30 phút!',
        impact: 'Gây hoang mang tưởng cấu hình DNS bị sai hoặc làm trễ giờ ra mắt sản phẩm.',
        mitigation: 'Theo chuẩn RFC 2308, Resolver cache cả câu trả lời lỗi `NXDOMAIN` theo thông số `SOA Minimum TTL`. Hãy chạy `ipconfig /flushdns` và kiểm tra trực tiếp bằng `nslookup newapp.vn 1.1.1.1`.',
      },
      {
        title: 'Bẫy đặt `CNAME` ngay ở tên miền gốc (Zone Apex — ví dụ `myshop.vn`)',
        scenario: 'Chủ shop muốn trỏ trực tiếp `myshop.vn` (không có `www.`) bằng bản ghi `CNAME` sang `myshop.vercel.app`, trong khi tên miền đó đang có sẵn bản ghi `MX` nhận email Google Workspace.',
        impact: 'Theo RFC 1034, bản ghi `CNAME` độc quyền — **không được tồn tại song song** với bất kỳ bản ghi nào khác (`NS`, `SOA`, `MX`, `TXT`) tại cùng một tên! Cấu hình sai sẽ làm chết toàn bộ hệ thống nhận email công ty!',
        mitigation: 'Dùng bản ghi `A` cho tên miền gốc, hoặc dùng nhà cung cấp DNS hỗ trợ **`CNAME Flattening` / `ALIAS` / `ANAME`** (như Cloudflare, Route53 Alias) để tự phân giải sang IP ngầm ở phía sau.',
      },
      {
        title: 'DNS Hijacking tại Wi-Fi công cộng & Tầm quan trọng của HTTPS',
        scenario: 'Router Wi-Fi miễn phí ở quán cà phê bị kẻ xấu cấu hình lại DNS Resolver độc hại, trả IP máy chủ giả mạo khi khách truy cập `vietcombank.com.vn`.',
        impact: 'Khách có nguy cơ bị lừa sang trang web giả đánh cắp mật khẩu nếu dùng HTTP thường hoặc bỏ qua cảnh báo đỏ của trình duyệt.',
        mitigation: 'Bật **DNS over HTTPS (DoH)** trên trình duyệt/Windows 11 và tuyệt đối không bao giờ bấm "Tiếp tục truy cập không an toàn" khi chứng chỉ HTTPS báo không khớp tên miền.',
      },
      {
        title: 'DNS Round-Robin & GeoDNS — Một tên miền trả về nhiều địa chỉ IP',
        scenario: 'Khi chạy `nslookup shopee.vn` hay `nslookup google.com`, bạn nhận về danh sách 3–6 địa chỉ IP khác nhau, và người ở Hà Nội nhận IP khác người ở Mỹ.',
        impact: 'Lập trình viên mới tưởng cấu hình bị trùng hoặc viết code hardcode 1 IP duy nhất khiến hệ thống sập khi IP đó bảo trì.',
        mitigation: 'Các hệ thống lớn dùng **GeoDNS / Anycast** để tự động trả về IP của cụm máy chủ gần vị trí người dùng nhất, kết hợp trả nhiều IP để cân bằng tải và dự phòng sự cố.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Chuyển đổi website sang máy chủ có IP mới (Server Migration)',
        junior: 'Để nguyên `TTL = 86400` (24 giờ), tới giờ chuyển thì đổi bản ghi `A` rồi tắt luôn server cũ → mất nửa lượng khách suốt cả ngày hôm sau.',
        senior: 'Hạ `TTL` xuống `60s` trước 48 giờ; kiểm thử server mới bằng `curl.exe --resolve`; tới giờ G đổi bản ghi `A` và giữ server cũ chạy song song (hoặc proxy tạm sang server mới) tới khi log về 0 mới tắt.',
      },
      {
        topic: 'Chẩn đoán lỗi tên miền sau khi cấu hình',
        junior: 'Chỉ ngồi bấm F5 trên Chrome rồi kết luận "chắc DNS chưa lan truyền, chờ mai tính".',
        senior: 'Chạy `nslookup domain.vn 1.1.1.1` và truy vấn thẳng Authoritative NS để phân biệt ngay trong 10 giây: lỗi do cấu hình bản ghi gốc sai hay chỉ do Cache cục bộ chưa hết `TTL`.',
      },
      {
        topic: 'Chọn giá trị `TTL` tối ưu cho hệ thống production',
        junior: 'Đặt `TTL = 1 giây` cho mọi tên miền với suy nghĩ "lúc nào đổi cũng có hiệu lực ngay".',
        senior: 'Hiểu `TTL` quá thấp giết chết DNS Cache → tăng thêm 50–100 ms độ trễ cho mọi phiên truy cập mới và đội chi phí truy vấn DNS (AWS Route53 tính tiền theo triệu query). Bình thường giữ `300–3600s`, chỉ hạ xuống `60s` trước khi chuyển đổi hạ tầng.',
      },
    ],
    myths: [
      {
        myth: 'Đổi bản ghi DNS xong phải chờ nó "lan truyền" (propagate) qua từng máy chủ khắp thế giới.',
        truth:
          'Không hề có cơ chế "đẩy file lan truyền" nào cả! DNS hoạt động theo cơ chế **kéo (Pull + Cache)**. Bạn phải chờ đơn giản vì các Resolver cũ đang lưu kết quả cũ trong bộ nhớ đệm cho tới khi đếm ngược hết hạn `TTL`.',
      },
      {
        myth: 'Trên toàn thế giới chỉ có đúng 13 máy chủ Root vật lý, nên nếu đánh sập 13 máy đó là sập cả Internet.',
        truth:
          'Có 13 *địa chỉ IP gốc* (`a.root-servers.net` tới `m.root-servers.net`), nhưng nhờ công nghệ định tuyến **Anycast**, 13 cái tên đó thực chất được nhân bản thành **hơn 1.700 cụm máy chủ vật lý** rải khắp toàn cầu (có cả cụm đặt tại Việt Nam)!',
      },
      {
        myth: 'DNS luôn luôn và chỉ chạy trên giao thức UDP.',
        truth:
          'DNS mặc định dùng `UDP/53` cho nhanh, nhưng tự động chuyển sang `TCP/53` khi phản hồi lớn hơn giới hạn (như gói DNSSEC hoặc nhiều bản ghi TXT) hoặc khi đồng bộ vùng tên miền (Zone Transfer).',
      },
    ],
    references: [
      { label: 'RFC 1034 — Domain Names: Concepts and Facilities', url: 'https://datatracker.ietf.org/doc/html/rfc1034' },
      { label: 'RFC 8484 — DNS Queries over HTTPS (DoH)', url: 'https://datatracker.ietf.org/doc/html/rfc8484' },
      { label: 'Cloudflare Learning — What is DNS?', url: 'https://www.cloudflare.com/learning/dns/what-is-dns/' },
      { label: 'Root Server Technical Operations — Bản đồ >1.700 cụm Root toàn cầu', url: 'https://root-servers.org/' },
    ],
  },
  realWorld: [
    {
      app: 'Sự cố Facebook / Instagram / WhatsApp sập toàn cầu (10/2021)',
      tag: 'Case lịch sử',
      title: '6 tiếng tê liệt toàn cầu vì thế giới không còn tìm thấy máy chủ Authoritative DNS',
      story:
        'Ngày 4/10/2021, một lệnh bảo trì định tuyến BGP sai sót vô tình rút toàn bộ các máy chủ **Authoritative Name Server** của Facebook ra khỏi bản đồ Internet. Dù hàng trăm nghìn máy chủ web và database bên trong Datacenter vẫn chạy khỏe mạnh, hơn 3 tỷ người dùng toàn cầu gõ `facebook.com` đều nhận `SERVFAIL` vì Resolver không còn đường nào hỏi IP của Facebook — gây thiệt hại ước tính hơn 60 triệu USD doanh thu quảng cáo chỉ trong 6 giờ.',
      takeaway: 'DNS là cánh cửa sống còn của mọi dịch vụ Internet — DNS gặp sự cố thì website như biến mất khỏi bản đồ.',
    },
    {
      app: 'Triển khai tên miền `.vn` thực tế (Shopee / Doanh nghiệp VN + Vercel / Cloudflare)',
      tag: 'Cấu hình thật',
      title: 'Cách trỏ `myshop.vn` về Vercel mà vẫn giữ nguyên email công ty `@myshop.vn`',
      story:
        'Khi một startup Việt Nam mua tên miền `myshop.vn` và deploy giao diện lên Vercel, họ giữ nguyên các bản ghi `MX` và `TXT` (SPF/DKIM của Google Workspace) để nhân viên nhận email bình thường, tạo bản ghi `A` cho tên miền gốc `myshop.vn` trỏ về IP Vercel (hoặc dùng Cloudflare CNAME Flattening), và tạo `CNAME` cho `www.myshop.vn` trỏ về `cname.vercel-dns.com`. Nhờ tách bạch rõ từng loại bản ghi, web và email chạy hoàn toàn độc lập!',
      takeaway: 'Hiểu rõ chức năng từng bản ghi DNS (`A`, `CNAME`, `MX`, `TXT`) giúp bạn tự tin quản trị hạ tầng tên miền không sợ bấm nhầm làm sập email.',
    },
    {
      app: 'Cloudflare `1.1.1.1` & Google `8.8.8.8` tại Việt Nam',
      tag: 'Anycast & Tốc độ',
      title: 'Vì sao đổi DNS sang `1.1.1.1` đôi khi giúp mở web nhanh và ổn định hơn DNS mặc định?',
      story:
        'Cả Cloudflare (`1.1.1.1`) và Google (`8.8.8.8`) đều đặt cụm máy chủ Resolver Anycast ngay tại Việt Nam và Singapore với tỷ lệ Cache HIT cực cao (vì hàng triệu người dùng chung 1 cụm Cache lớn), tốc độ tra cứu trung bình chỉ **10–18 ms** và hỗ trợ đầy đủ mã hóa **DoH/DoT** chống can thiệp DNS.',
      takeaway: 'Chọn Resolver nhanh, gần vị trí địa lý và có tỷ lệ Cache HIT cao giúp cắt giảm ngay vài chục mili-giây ở mọi trang web mới.',
    },
  ],
  lab: {
    summary: 'Thử nghiệm mô phỏng **DNS Resolver & TTL** ở phía trên (xem Cache MISS lần 1 vs Cache HIT lần 2), sau đó dùng `nslookup` và `ipconfig` ngay trên Windows PowerShell để soi DNS thật.',
    tools: ['PowerShell', 'nslookup', 'ipconfig'],
    steps: [
      {
        title: 'Bước 1: Tra cứu bản ghi `A` của `shopee.vn` và quan sát lần 1 vs lần 2',
        instruction: 'Chạy `nslookup shopee.vn` để hỏi địa chỉ IP từ Resolver mặc định (thử chạy 2 lần liên tiếp trong Terminal mô phỏng phía trên để thấy Cache MISS lần 1 chuyển sang Cache HIT lần 2!).',
        command: 'nslookup shopee.vn',
        expectedOutput: 'Server:  dns.google (hoặc Router/ISP)\nName:    shopee.vn\nAddresses:  143.92.73.10\n            143.92.73.11',
      },
      {
        title: 'Bước 2: Soi bản ghi `MX` (Email) và `TXT` (SPF xác minh) của Google',
        instruction: 'Dùng cờ `-type=MX` và `-type=TXT` để thấy tận mắt DNS không chỉ lưu mỗi địa chỉ IP mà còn điều phối toàn bộ hệ thống email thế giới.',
        command: 'nslookup -type=MX gmail.com; nslookup -type=TXT google.com',
        expectedOutput: 'gmail.com  MX preference = 5, mail exchanger = gmail-smtp-in.l.google.com\n"v=spf1 include:_spf.google.com ~all"',
      },
      {
        title: 'Bước 3: Soi bộ nhớ đệm DNS (DNS Cache) đang lưu trên Windows kèm số giây TTL còn lại',
        instruction: 'Chạy `ipconfig /displaydns` và lấy 20 dòng đầu tiên để thấy tên miền, IP và dòng `Time To Live` đang đếm ngược từng giây ngay trong RAM Windows!',
        command: 'ipconfig /displaydns | Select-Object -First 20',
        expectedOutput: 'shopee.vn\n----------------------------------------\nRecord Name . . . . . : shopee.vn\nRecord Type . . . . . : 1\nTime To Live  . . . . : 284\nA (Host) Record . . . : 143.92.73.10',
      },
      {
        title: 'Bước 4: Xóa sạch DNS Cache cục bộ trên Windows bằng `/flushdns`',
        instruction: 'Khi bạn vừa đổi IP tên miền nhưng máy tính vẫn nhớ IP cũ, chạy `ipconfig /flushdns` để ép Windows xóa trắng cache và tra cứu lại bản mới nhất.',
        command: 'ipconfig /flushdns',
        expectedOutput: 'Windows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.',
      },
      {
        title: 'Bước 5: Kiểm tra chéo trực tiếp bằng máy chủ Cloudflare `1.1.1.1`',
        instruction: 'Truyền thêm tham số `1.1.1.1` ở cuối lệnh `nslookup` để bỏ qua Resolver của nhà mạng ISP và hỏi thẳng Cloudflare — cách kỹ sư hay dùng để tách lỗi DNS nhà mạng khỏi lỗi cấu hình gốc.',
        command: 'nslookup shopee.vn 1.1.1.1',
        expectedOutput: 'Server:  one.one.one.one\nAddress:  1.1.1.1\n\nNon-authoritative answer:\nName:    shopee.vn\nAddresses:  143.92.73.10',
      },
    ],
    reflectionQuestions: [
      'Tại sao dòng kết quả của `nslookup shopee.vn 1.1.1.1` lại ghi `"Non-authoritative answer"`? Khi nào thì câu trả lời mới là `"Authoritative"`?',
      'Vì sao một hệ thống lớn như `shopee.vn` hay `google.com` trả về nhiều địa chỉ IPv4 cùng lúc cho bản ghi `A`?',
      'Nếu bạn truy cập được một website bằng địa chỉ IP trực tiếp nhưng không truy cập được bằng tên miền, bạn sẽ dùng 2 câu lệnh nào để chẩn đoán?',
    ],
  },
  quiz: [
    {
      id: 'm1-05-q1',
      kind: 'single',
      prompt: 'Thứ tự phân cấp tra cứu DNS khi bộ nhớ đệm (Cache) bị MISS hoàn toàn là gì?',
      options: [
        'Authoritative NS → TLD (.vn) → Root (.)',
        'Root (.) → TLD → Authoritative NS',
        'TLD (.vn) → Root (.) → Authoritative NS',
        'Recursive Resolver → Authoritative NS → Root',
      ],
      correctIndex: 1,
      explanation: 'Recursive Resolver luôn đi từ đỉnh cây phân cấp xuống dưới: hỏi Root (`.`) để biết TLD (`.vn`), hỏi TLD để biết Authoritative NS (`ns1.shopee.vn`), rồi hỏi Authoritative NS để lấy bản ghi `A`/`AAAA` cuối cùng.',
    },
    {
      id: 'm1-05-q2',
      kind: 'single',
      prompt: 'Bản ghi `MX` trong DNS có chức năng gì?',
      options: [
        'Ánh xạ tên miền trực tiếp sang địa chỉ IPv6 chuẩn 128 bit',
        'Chuyển hướng tên miền phụ sang một tên miền chính thức khác',
        'Chỉ định máy chủ tiếp nhận email cho tên miền đó',
        'Xác thực quyền sở hữu tên miền và chứa chính sách SPF/DKIM',
      ],
      correctIndex: 2,
      explanation: 'MX (Mail Exchange) cho các máy chủ gửi thư trên thế giới biết phải chuyển email gửi tới `@tenmien.vn` sang máy chủ mail nào. IPv6 dùng bản ghi `AAAA`.',
    },
    {
      id: 'm1-05-q3',
      kind: 'single',
      prompt: 'Giá trị `TTL = 300` trên một bản ghi DNS có ý nghĩa chính xác là gì?',
      options: [
        'Resolver và Client được lưu bản ghi trong Cache tối đa 300 giây',
        'Gói truy vấn DNS chỉ được đi qua tối đa 300 Router trung gian trước khi hủy',
        'Thời gian chờ phản hồi tối đa của truy vấn DNS là 300 ms trước khi timeout',
        'Bản ghi DNS sẽ tự động bị xóa khỏi máy chủ Authoritative NS sau 300 phút',
      ],
      correctIndex: 0,
      explanation: 'TTL (Time To Live) trong DNS tính bằng giây, quy định thời gian sống của bản ghi trong Cache trước khi bắt buộc phải truy vấn lại bản mới.',
    },
    {
      id: 'm1-05-q4',
      kind: 'incident',
      context: 'Nhân viên báo không truy cập được trang nội bộ `portal.congty.vn` với thông báo `DNS_PROBE_FINISHED_NXDOMAIN`. Tuy nhiên khi bạn gõ thẳng địa chỉ IP máy chủ vào trình duyệt thì máy chủ vẫn phản hồi.',
      prompt: 'Sự cố đang nằm ở đâu?',
      options: [
        'Tường lửa trên máy chủ đang chặn cổng 443 với các yêu cầu dùng tên miền gốc',
        'Chứng chỉ TLS/SSL của máy chủ đã hết hạn nên trình duyệt từ chối phân giải',
        'Máy chủ web Nginx chưa cấu hình virtual host nên trả về mã lỗi `NXDOMAIN`',
        'Lỗi phân giải DNS (thiếu bản ghi A, hết hạn tên miền hoặc sai NS)',
      ],
      correctIndex: 3,
      explanation: '`NXDOMAIN` (Non-Existent Domain) khẳng định hệ thống DNS không tìm thấy bản ghi cho tên miền này, trong khi máy chủ ở địa chỉ IP vẫn hoạt động bình thường.',
    },
    {
      id: 'm1-05-q5',
      kind: 'incident',
      context: 'Đội hạ tầng vừa đổi bản ghi `A` của `shop.vn` sang IP máy chủ mới 5 phút trước. Trước đó bản ghi cũ để `TTL = 86400` (24 giờ). Bạn kiểm tra bằng `nslookup shop.vn 1.1.1.1` đã thấy IP mới, nhưng hơn nửa khách hàng dùng nhà mạng cũ vẫn bị trỏ về server cũ!',
      prompt: 'Nguyên nhân chính xác nhất là gì?',
      options: [
        'Authoritative NS mới đồng bộ xong cho Cloudflare, chưa kịp đẩy dữ liệu sang ISP',
        'Resolver nhà mạng cũ vẫn giữ Cache IP cũ vì `TTL` 24 giờ chưa hết',
        'Bản ghi `A` mới bị trùng với bản ghi `MX` nên các ISP tự động quay về IP cũ',
        'Kết nối TCP Keep-Alive của trình duyệt giữ cố định IP cũ suốt 24 giờ liên tục',
      ],
      correctIndex: 1,
      explanation: 'Các Resolver đã tra cứu `shop.vn` trước thời điểm đổi sẽ tiếp tục trả về IP cũ cho tới khi đếm ngược hết 86.400 giây. Đó là lý do trước khi chuyển server phải hạ TTL xuống 60s trước ít nhất 24 giờ!',
    },
    {
      id: 'm1-05-q6',
      kind: 'single',
      prompt: 'Vì sao chuẩn RFC 1034 cấm đặt bản ghi `CNAME` trực tiếp ở tên miền gốc (Zone Apex, ví dụ `myshop.vn`) nếu tên miền đó cần chạy email và NS?',
      options: [
        '`CNAME` chỉ phân giải được tên miền phụ dạng `www.` và không hỗ trợ giao thức HTTPS/TLS',
        '`CNAME` làm vòng lặp tra cứu vô hạn vì tên miền gốc không thể có trường `TTL` riêng lẻ',
        '`CNAME` không được tồn tại cùng các bản ghi khác (`NS`, `SOA`, `MX`) tại cùng tên',
        '`CNAME` chỉ hỗ trợ IPv4 nên sẽ vô hiệu hóa toàn bộ bản ghi `AAAA` của nhà mạng di động',
      ],
      correctIndex: 2,
      explanation: 'Tên miền gốc luôn bắt buộc có sẵn bản ghi `SOA` và `NS` (và thường có `MX`, `TXT`). Đặt `CNAME` ở gốc vi phạm chuẩn DNS và gây xung đột nghiêm trọng — hãy dùng bản ghi `A` hoặc tính năng `CNAME Flattening` / `ALIAS`.',
    },
  ],
  interview: [
    {
      question: 'Công ty sắp chuyển website sang máy chủ có IP mới và yêu cầu KHÔNG gián đoạn (Zero Downtime). Bạn lập kế hoạch xử lý DNS như thế nào?',
      answer:
        'Tôi thực hiện 4 bước: (1) **Trước ít nhất bằng thời gian TTL cũ** (ví dụ TTL cũ là 86.400s thì làm trước 48 giờ), hạ `TTL` bản ghi `A` xuống `60 giây`; (2) Kiểm thử trước server mới bằng `curl.exe --resolve domain:443:<new-ip>` để chắc chắn web + chứng chỉ SSL chạy hoàn hảo; (3) Tới giờ G, cập nhật bản ghi `A` sang IP mới (tuyệt đối không đụng vào `MX`/`TXT` email); (4) **Giữ server cũ chạy song song** (hoặc cấu hình Nginx ở server cũ proxy tạm sang server mới) thêm 24h để đón lưu lượng sót từ các ISP/client phớt lờ TTL, rồi mới tắt server cũ và nâng lại `TTL` lên `300–3600s`.',
    },
    {
      question: 'Phân biệt bản ghi `A`, `CNAME` và tính năng `CNAME Flattening` / `ALIAS` của Cloudflare hoặc Route53.',
      answer:
        'Bản ghi `A` ánh xạ trực tiếp một tên miền sang địa chỉ **IPv4** cố định. Bản ghi `CNAME` ánh xạ một tên miền sang **một tên miền khác** (rất tiện khi trỏ sang PaaS/CDN có IP hay đổi), nhưng chuẩn DNS cấm đặt `CNAME` ở tên miền gốc (Zone Apex như `example.com`) vì xung đột với `NS`/`SOA`/`MX`. `CNAME Flattening` (Cloudflare) hay `ALIAS` (AWS Route53) giải quyết việc này bằng cách cho bạn cấu hình giống CNAME ở tên miền gốc, nhưng máy chủ DNS tự ngầm phân giải tên miền đích ra IP rồi trả về cho Client đúng dạng bản ghi **`A`** hợp chuẩn!',
    },
    {
      question: 'Tại sao DNS truyền thống lại bị xem là điểm yếu quyền riêng tư ngay cả khi người dùng chỉ truy cập các trang HTTPS, và DoH giải quyết điều đó ra sao?',
      answer:
        'Dù nội dung trang web được HTTPS mã hóa, trước khi mở kết nối HTTPS thì máy bạn vẫn phải gửi truy vấn DNS bằng văn bản rõ qua `UDP/53` — nên nhà mạng ISP hoặc quản trị viên Wi-Fi công cộng vẫn thấy trọn vẹn mọi tên miền bạn truy cập và có thể chặn/giả mạo câu trả lời DNS. **DoH (DNS over HTTPS)** mã hóa truy vấn DNS và gửi qua kết nối HTTPS cổng `443` tới Resolver tin cậy (như `1.1.1.1` hoặc `8.8.8.8`), ngăn bên trung gian đọc trộm hoặc chỉnh sửa câu trả lời DNS.',
    },
  ],
  deliverable: {
    title: 'Kế hoạch chuyển đổi DNS không gián đoạn (Zero-Downtime DNS Migration)',
    brief: `Bối cảnh: Website shopx.vn đang trỏ bản ghi A về server cũ 103.1.1.1 với TTL = 86400 (24 giờ). Công ty cũng đang dùng Google Workspace để nhận email @shopx.vn (có sẵn bản ghi MX và TXT SPF/DKIM).
Thứ 7 lúc 22:00 công ty cần chuyển web sang server mới 103.2.2.2 mà KHÔNG làm gián đoạn khách hàng và KHÔNG làm mất email.
Hãy lập checklist chi tiết theo 4 mốc thời gian: Trước 48h · Trước 1h · Đúng 22:00 · Sau chuyển đổi.`,
    rubric: [
      '30% Hạ TTL xuống 60s sớm hơn ít nhất 24h (lớn hơn TTL cũ) trước thời điểm chuyển',
      '25% Bảo toàn tuyệt đối bản ghi MX/TXT email, không dùng CNAME đè lên tên miền gốc shopx.vn',
      '25% Giữ server cũ chạy song song (hoặc reverse proxy tạm sang server mới) để đón traffic từ các ISP phớt lờ TTL',
      '20% Có bước kiểm chứng trước bằng curl.exe --resolve, kiểm tra chéo nslookup 1.1.1.1 và nâng lại TTL sau khi ổn định',
    ],
    sampleSolution: `1) Thứ 5 (Trước 48h — lớn hơn TTL cũ 24h):
- Hạ TTL của bản ghi A (shopx.vn và www.shopx.vn) từ 86400 giây xuống 60 giây.
- Sao lưu toàn bộ cấu hình zone hiện tại, đặc biệt giữ nguyên tuyệt đối các bản ghi MX và TXT (SPF/DKIM/DMARC) của Google Workspace.

2) Thứ 7 · 21:00 (Trước 1h):
- Kiểm thử trước server mới 103.2.2.2 khi chưa đổi DNS bằng lệnh:
  curl.exe -I --resolve shopx.vn:443:103.2.2.2 https://shopx.vn
- Xác nhận server mới trả về 200 OK và chứng chỉ HTTPS hợp lệ cho shopx.vn.

3) Thứ 7 · 22:00 (Giờ G):
- Cập nhật bản ghi A của shopx.vn sang 103.2.2.2 (giữ TTL = 60s). Tuyệt đối không xóa MX/TXT và không thay bằng CNAME ở tên miền gốc.

4) Sau chuyển đổi (22:05 → Thứ 2):
- Kiểm tra chéo từ nhiều Resolver: nslookup shopx.vn 1.1.1.1 và nslookup shopx.vn 8.8.8.8.
- Giữ server cũ 103.1.1.1 bật thêm 24h (cấu hình Nginx trên server cũ proxy toàn bộ request sang 103.2.2.2) để xử lý triệt để các ISP/app cũ cố tình giữ cache quá TTL.
- Thứ 2 (khi log truy cập server cũ về 0): tắt server cũ và tăng lại TTL lên 300–3600 giây để tối ưu Cache HIT.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao ta không đặt `TTL = 1 giây` cho mọi tên miền để lúc nào đổi IP cũng có hiệu lực tức thì?',
      expectedPoints: 'TTL quá thấp vô hiệu hóa hoàn toàn DNS Cache: mỗi lượt truy cập mới lại phải hỏi thẳng về Authoritative NS → cộng thêm 50–100 ms độ trễ cho người dùng, làm tăng gấp hàng trăm lần chi phí truy vấn DNS (AWS Route53 tính phí theo triệu query), và khiến Authoritative NS dễ sập khi lượng truy cập tăng vọt.',
    },
    {
      role: 'Security Lead',
      question: 'Một nhân viên dùng Wi-Fi công cộng bị DNS Hijacking lái `nganhang.vn` sang IP của hacker. Tại sao HTTPS vẫn cứu được người dùng (nếu họ không tự bấm bỏ qua cảnh báo)?',
      expectedPoints: 'Vì hacker không sở hữu Private Key khớp với chứng chỉ số hợp lệ cho tên miền `nganhang.vn` do tổ chức chứng thực (CA) cấp. Ngay khi trình duyệt bắt tay TLS tới IP giả đó, bước kiểm tra chữ ký chứng chỉ và tên miền (SAN/CN) sẽ thất bại lập tức và trình duyệt chặn đứng kết nối bằng màn hình cảnh báo đỏ.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Đội hạ tầng vừa đổi bản ghi A sang server mới 2 tiếng trước (đã hạ TTL = 60s từ hôm trước), nhưng vẫn còn 3% lượng traffic đổ về server cũ. Tại sao?',
      expectedPoints: 'Một số ISP hoặc proxy doanh nghiệp cũ cố tình phớt lờ TTL thấp (clamping) và ép giữ cache tối thiểu 1–24 giờ; ngoài ra một số app mobile, JVM cũ hoặc kết nối TCP Keep-Alive/WebSocket mở sẵn trước giờ G vẫn tiếp tục gửi request vào kết nối cũ cho tới khi đóng lại.',
    },
  ],
};

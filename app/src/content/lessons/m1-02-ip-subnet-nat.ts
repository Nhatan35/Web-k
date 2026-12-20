import type { Lesson } from '../../types';

export const m1_02_ip_subnet_nat: Lesson = {
  slug: 'm1-02-ip-subnet-nat',
  module: 1,
  order: 2,
  code: '1.2',
  title: 'Địa chỉ IP, Subnet & NAT',
  subtitle: 'Hiểu vì sao hàng tỷ thiết bị không cạn kiệt IPv4 nhờ IP Private, NAT ở router nhà bạn và IPv6.',
  minutes: 14,
  level: 'beginner',
  simulator: 'nat-cidr',
  outcomes: [
    'Phân biệt IPv4 (32 bit) và IPv6 (128 bit)',
    'Phân biệt IP Public, IP Private (192.168.x.x, 10.x.x.x) và localhost (127.0.0.1)',
    'Hiểu cách Router dùng NAT để cả nhà dùng chung 1 IP Public',
    'Đọc được ký hiệu Subnet / CIDR cơ bản (ví dụ /24 = 254 thiết bị)',
  ],
  nodes: [
    { id: 'laptop', kind: 'browser', label: 'Laptop', sublabel: '192.168.1.10', x: 130, y: 120 },
    { id: 'phone', kind: 'phone', label: 'Điện thoại', sublabel: '192.168.1.11', x: 130, y: 340 },
    { id: 'router', kind: 'router', label: 'Router NAT', sublabel: 'LAN .1 | WAN 113.190.x.x', x: 500, y: 230 },
    { id: 'server', kind: 'server', label: 'Server Shopee', sublabel: '143.92.73.10', x: 860, y: 230 },
  ],
  edges: [
    { from: 'laptop', to: 'router', label: 'Mạng nội bộ (LAN)' },
    { from: 'phone', to: 'router', label: 'Mạng nội bộ (LAN)' },
    { from: 'router', to: 'server', label: 'Internet (WAN)' },
  ],
  steps: [
    {
      title: 'Vấn đề: IPv4 chỉ có 4,3 tỷ địa chỉ — nhưng thế giới có hơn 20 tỷ thiết bị!',
      shortTitle: 'Cạn IPv4',
      phase: 'problem',
      body: 'Một địa chỉ `IPv4` dài 32 bit (4 số 0–255), tính ra tối đa **2³² ≈ 4,3 tỷ** địa chỉ. Với hàng tỷ điện thoại, laptop, camera, tivi thông minh, IPv4 đã cạn sạch từ nhiều năm trước.',
      visibleNodes: ['laptop', 'phone', 'server'],
      highlight: ['laptop', 'phone'],
      packets: [],
      metrics: { 'Tổng IPv4': '4,3 tỷ', 'Thiết bị toàn cầu': '> 20 tỷ' },
    },
    {
      title: 'Giải pháp 1: IP Private cho mạng nội bộ + DHCP',
      shortTitle: 'IP Private',
      phase: 'setup',
      body: 'Router nhà bạn chạy `DHCP` để tự cấp địa chỉ **IP Private** (như `192.168.1.10`, `192.168.1.11`). Nhà bạn và nhà hàng xóm đều có thể dùng cùng dải `192.168.1.x` mà không đụng nhau, vì IP này không đi thẳng ra Internet.',
      visibleNodes: ['laptop', 'phone', 'router'],
      highlight: ['router'],
      packets: [
        { from: 'router', to: 'laptop', type: 'event', label: 'DHCP cấp .10' },
        { from: 'router', to: 'phone', type: 'event', label: 'DHCP cấp .11' },
      ],
      metrics: { 'Dải Private phổ biến': '192.168.0.0/16', 'Cấp tự động bởi': 'DHCP' },
    },
    {
      title: 'Giải pháp 2: NAT — "người gác cổng đổi địa chỉ"',
      shortTitle: 'NAT hoạt động',
      phase: 'solution',
      body: 'Khi Laptop (`192.168.1.10`) gửi gói tin ra Shopee, `Router` thực hiện `NAT`: nó **thay địa chỉ nguồn** thành IP Public duy nhất của nhà bạn (`113.190.x.x`) và ghi sổ nhớ rằng cổng `50001` thuộc về Laptop.',
      visibleNodes: ['laptop', 'phone', 'router', 'server'],
      highlight: ['router'],
      packets: [
        { from: 'laptop', to: 'router', type: 'request', label: 'Từ 192.168.1.10:50001' },
        { from: 'router', to: 'server', type: 'request', label: 'Đổi → 113.190.x.x:50001' },
      ],
      metrics: { 'IP Public cả nhà': '1 địa chỉ', 'Bảng NAT': '50001 → Laptop' },
      callouts: [
        {
          kind: 'key',
          text: 'Server ngoài Internet chỉ thấy IP Public của Router, hoàn toàn không thấy `192.168.1.10` bên trong nhà bạn.',
        },
      ],
    },
    {
      title: 'Khi phản hồi quay về, Router tra bảng NAT để trả đúng máy',
      shortTitle: 'Trả về LAN',
      phase: 'solution',
      body: 'Shopee gửi trả về `113.190.x.x:50001`. Router tra sổ thấy `50001` là của Laptop, nên đổi lại đích thành `192.168.1.10` rồi đẩy vào Wi-Fi cho Laptop — không bao giờ nhầm sang Điện thoại.',
      visibleNodes: ['laptop', 'phone', 'router', 'server'],
      packets: [
        { from: 'server', to: 'router', type: 'response', label: 'Tới 113.190.x.x:50001' },
        { from: 'router', to: 'laptop', type: 'response', label: 'Trả → 192.168.1.10' },
      ],
      metrics: { 'Độ chính xác': '100% đúng thiết bị' },
    },
    {
      title: 'Hệ quả của NAT: vì sao ngoài Internet không tự gọi vào máy bạn được?',
      shortTitle: 'Chiều ngược lại',
      phase: 'problem',
      body: 'Nếu ai đó ngoài Internet bất ngờ gửi gói tin tới `113.190.x.x` mà trước đó máy bạn chưa hỏi họ, bảng NAT không có dòng tương ứng nên Router **chặn luôn**. Đây là lý do muốn xem camera ở nhà từ xa phải mở port (Port Forwarding) hoặc đi qua server trung gian của hãng.',
      visibleNodes: ['laptop', 'router', 'server'],
      highlight: ['router'],
      packets: [{ from: 'server', to: 'router', type: 'lost', label: 'Không có trong bảng NAT → Chặn' }],
      metrics: { 'Tác dụng phụ tốt': 'Chống quét từ ngoài' },
    },
    {
      title: 'Địa chỉ đặc biệt: localhost (127.0.0.1)',
      shortTitle: 'localhost',
      phase: 'setup',
      body: 'Khi bạn tự viết server học tập trên máy mình, bạn truy cập `http://localhost:3000` (tương đương `127.0.0.1`). Đây là địa chỉ **loopback**: gói tin quay vòng ngay trong hệ điều hành, không hề đi ra card mạng hay Router.',
      visibleNodes: ['laptop'],
      highlight: ['laptop'],
      packets: [],
      metrics: { 'Loopback IPv4': '127.0.0.1', 'Loopback IPv6': '::1' },
    },
    {
      title: 'Tương lai dài hạn: IPv6 và ký hiệu CIDR',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: '`IPv6` dùng 128 bit (khoảng **3,4 × 10³⁸** địa chỉ — đủ cấp cho từng hạt cát trên Trái Đất). Đồng thời, ký hiệu `CIDR` như `192.168.1.0/24` giúp chia mạng gọn gàng: 24 bit đầu là tên mạng, 8 bit còn lại cho thiết bị.',
      visibleNodes: ['laptop', 'phone', 'router', 'server'],
      packets: [
        { from: 'phone', to: 'router', type: 'request', label: 'LAN' },
        { from: 'router', to: 'server', type: 'request', label: 'IPv4 NAT / IPv6' },
      ],
      metrics: { 'IPv6': '128 bit', '/24 chứa': '254 thiết bị' },
    },
  ],
  theory: {
    intro:
      'Địa chỉ IP là "số nhà" của mọi thiết bị trên Internet. Nghe tới các từ như `IPv4`, `IP Private`, `Subnet`, `NAT`, `localhost` có vẻ rối rắm — nhưng chỉ cần hình dung **một tòa chung cư có bác bảo vệ lễ tân**, bạn sẽ hiểu sạch 100% trong 30 giây!',
    beginnerAnalogy: {
      headline: 'IP Public là địa chỉ tòa chung cư, IP Private là số phòng, còn NAT là bác bảo vệ lễ tân!',
      story:
        'Hãy tưởng tượng gia đình bạn sống trong một **tòa chung cư ở mặt tiền đường số `113.190.45.2`** (đó là **IP Public** duy nhất mà cả thế giới ngoài đường nhìn thấy).\n- Bên trong tòa nhà có các căn hộ **Phòng 10** (Laptop: `192.168.1.10`) và **Phòng 11** (Điện thoại: `192.168.1.11`). Tòa chung cư của nhà hàng xóm cũng có Phòng 10 và Phòng 11 mà chẳng sao cả, vì số phòng đó chỉ dùng nội bộ (**IP Private**).\n- Khi Phòng 10 đặt mua hàng trên Shopee, không thể ghi địa chỉ ngoài đường là "Phòng 10" được (shipper không biết chung cư nào!). Thế là **bác bảo vệ lễ tân ở sảnh (`Router NAT`)** ghi vào sổ: *"Đơn mã #60001 là của Phòng 10"*, rồi ghi địa chỉ giao hàng là **mặt tiền `113.190.45.2` (mã #60001)**.\n- Khi shipper giao tới mặt tiền, bác bảo vệ lật sổ thấy `#60001` → mang thẳng lên Phòng 10! Còn nếu một người lạ tự dưng đứng ngoài sảnh đòi vào mà **không có tên trong sổ**, bác bảo vệ chặn ngay ở cửa!',
      mapping: [
        {
          realLife: 'Địa chỉ mặt tiền duy nhất của tòa chung cư',
          techConcept: 'IP Public (`113.190.45.2`)',
          meaning: 'Địa chỉ thật trên bản đồ Internet mà nhà mạng cấp cho cục Router nhà bạn — toàn thế giới nhìn thấy số này.',
        },
        {
          realLife: 'Số căn hộ bên trong tòa nhà (Phòng 10, Phòng 11)',
          techConcept: 'IP Private (`192.168.1.10`)',
          meaning: 'Địa chỉ nội bộ chỉ có tác dụng trong Wi-Fi nhà bạn; hàng triệu gia đình khác dùng trùng số này vẫn bình thường.',
        },
        {
          realLife: 'Bác bảo vệ lễ tân ghi sổ nhận hàng giùm cả tòa nhà',
          techConcept: '`NAT` ở Router',
          meaning: 'Thay IP nội bộ thành IP Public khi đi ra và tra sổ chuyển đúng về máy khi phản hồi quay về.',
        },
        {
          realLife: 'Người quản lý tự động phát số phòng cho khách mới tới',
          techConcept: '`DHCP`',
          meaning: 'Tính năng giúp điện thoại vừa bấm kết nối Wi-Fi là tự có ngay IP `192.168.1.x` mà bạn không phải tự gõ tay.',
        },
        {
          realLife: 'Tự viết giấy nhớ dán lên cửa tủ lạnh trong chính phòng mình',
          techConcept: '`localhost` (`127.0.0.1`)',
          meaning: 'Địa chỉ tự nói chuyện với chính máy tính của bạn, không bao giờ bước chân ra ngoài hành lang hay Internet.',
        },
      ],
    },
    sections: [
      {
        heading: 'Giải thích chậm: Vì sao IPv4 viết bằng 4 con số nhỏ hơn 256?',
        paragraphs: [
          'Máy tính chỉ hiểu dãy số nhị phân gồm hai ký tự `0` và `1` (gọi là **bit**). Một địa chỉ `IPv4` dài **32 bit** (ví dụ `11000000.10101000.00000001.00001010`). Vì con người không thể đọc nổi 32 số 0 và 1 dính liền nhau, người ta chia nó thành **4 nhóm, mỗi nhóm 8 bit** rồi đổi sang số thập phân quen thuộc: `192.168.1.10`.',
          'Mỗi nhóm 8 bit có đúng **2⁸ = 256 giá trị** (từ `0` đến `255`). Do đó bạn sẽ KHÔNG BAO GIỜ thấy địa chỉ IP hợp lệ nào có số lớn hơn `255` (ví dụ `192.168.300.1` là chắc chắn sai!).',
        ],
      },
      {
        heading: '3 dải IP Private chuẩn (RFC 1918)',
        paragraphs: ['Mọi router ngoài Internet đều biết 3 dải sau chỉ dành cho mạng nội bộ và sẽ không định tuyến chúng ra công cộng:'],
        table: {
          headers: ['Dải CIDR', 'Từ → Đến', 'Thường dùng ở đâu'],
          rows: [
            ['`10.0.0.0/8`', '10.0.0.0 – 10.255.255.255', 'Mạng doanh nghiệp lớn, AWS/GCP VPC, Docker'],
            ['`172.16.0.0/12`', '172.16.0.0 – 172.31.255.255', 'Mạng công ty vừa, cầu mạng mặc định của Docker'],
            ['`192.168.0.0/16`', '192.168.0.0 – 192.168.255.255', 'Router Wi-Fi gia đình (hay gặp `192.168.1.x`)'],
          ],
        },
      },
      {
        heading: 'Cách đọc nhanh ký hiệu Subnet / CIDR',
        paragraphs: [
          'Trong `192.168.1.0/24`, số `/24` nghĩa là **24 bit đầu tiên cố định** (tương đương 3 số đầu `192.168.1`), chỉ còn `32 - 24 = 8` bit cuối thay đổi (từ `0` đến `255` = 256 địa chỉ).',
          'Trừ đi 2 địa chỉ đặc biệt (`.0` là địa chỉ mạng, `.255` là broadcast gửi cho tất cả), mạng `/24` chứa tối đa **254 thiết bị** (`192.168.1.1` tới `192.168.1.254`).',
        ],
        table: {
          headers: ['CIDR', 'Subnet Mask', 'Tổng IP', 'Số thiết bị dùng được'],
          rows: [
            ['`/24`', '255.255.255.0', '256', '254'],
            ['`/16`', '255.255.0.0', '65.536', '65.534'],
            ['`/32`', '255.255.255.255', '1', '1 địa chỉ duy nhất (dùng trong quy tắc firewall)'],
          ],
        },
      },
      {
        heading: 'Cơ chế bảng NAT (PAT — Port Address Translation) hoạt động từng bước',
        paragraphs: [
          'Đa số router gia đình thực chất chạy **PAT (NAT quá tải theo cổng)** chứ không chỉ đổi 1-1 IP. Khi 2 máy trong nhà cùng truy cập `shopee.vn:443` một lúc, Router gán 2 cổng nguồn khác nhau ở mặt WAN để phân biệt:',
        ],
        code: {
          language: 'text',
          caption: 'Bảng ánh xạ NAT lưu trong RAM của Router nhà bạn',
          content: `Nguồn nội bộ (LAN)     →  Nguồn ra ngoài (WAN)     →  Đích (Server)
192.168.1.10:51001     →  113.190.45.2:60001       →  143.92.73.10:443 (Laptop)
192.168.1.11:51001     →  113.190.45.2:60002       →  143.92.73.10:443 (Điện thoại)
                          ^ Đổi cổng 51001 thành 60002 để không đụng Laptop!`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Double NAT / CGNAT (Nhà mạng gom nhiều hộ gia đình chung 1 IP Public)',
        scenario: 'Tại Việt Nam, nhiều gói 4G/FTTH dùng CGNAT: Router nhà bạn không nhận IP Public thật mà nhận IP `100.64.x.x` của nhà mạng, rồi nhà mạng lại NAT thêm lần nữa.',
        impact: 'Dù bạn đã cấu hình Port Forwarding trên Router nhà, bên ngoài vẫn KHÔNG truy cập vào được server/camera ở nhà.',
        mitigation: 'Kiểm tra IP WAN trong trang quản trị Router có trùng với `curl.exe https://ifconfig.me` không. Nếu khác → dùng Cloudflare Tunnel, Tailscale hoặc xin ISP mở IP Public/IPv6.',
      },
      {
        title: 'Tràn bảng NAT (NAT Port Exhaustion) ở văn phòng đông người hoặc NAT Gateway',
        scenario: 'Một công ty 500 nhân viên dùng chung 1 IP Public, hoặc một cụm backend trên AWS gọi API ngoài qua 1 NAT Gateway duy nhất với hàng chục nghìn kết nối đồng thời.',
        impact: 'Hết cổng tạm (tối đa ~64.000 cổng/đích) khiến kết nối mới bị rớt ngẫu nhiên dù CPU server chỉ 10%.',
        mitigation: 'Tái sử dụng kết nối (Keep-Alive / Connection Pooling) và gán thêm nhiều IP Public cho NAT Gateway.',
      },
      {
        title: 'Chặn nhầm khách hàng thật khi Rate-Limit theo IP',
        scenario: 'Hệ thống chống gian lận chặn IP Public nào gửi quá 100 request/phút.',
        impact: 'Cả một trường đại học, bệnh viện hoặc quán cà phê dùng chung 1 IP Public bị khóa truy cập hàng loạt.',
        mitigation: 'Kết hợp Rate-Limit theo User ID / Token / thiết bị thay vì chỉ khóa cứng theo IP đơn thuần.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phân biệt danh tính người dùng',
        junior: 'Nghĩ rằng "1 IP = 1 người dùng" nên dùng IP để khóa tài khoản hoặc đếm lượt truy cập duy nhất.',
        senior: 'Biết rõ 1 IP có thể là cả nghìn người (CGNAT/văn phòng), và 1 người đi từ Wi-Fi sang 4G đổi IP liên tục — không bao giờ đồng nhất IP với danh tính người dùng.',
      },
      {
        topic: 'Chia dải mạng VPC trên Cloud',
        junior: 'Tạo đại mạng `/24` cho cả công ty, 6 tháng sau hết IP phải đập đi xây lại toàn bộ hạ tầng.',
        senior: 'Quy hoạch CIDR dự phòng (ví dụ VPC `/16`, chia Public/Private Subnet `/20` hoặc `/22`) và tránh trùng dải `192.168.1.0/24` để không xung đột khi nhân viên bật VPN ở nhà.',
      },
    ],
    myths: [
      {
        myth: 'Nếu tôi gửi địa chỉ `192.168.1.10` cho bạn ở tỉnh khác, họ có thể truy cập máy tôi.',
        truth:
          'Không thể! `192.168.1.10` là IP Private chỉ có ý nghĩa trong mạng Wi-Fi nhà bạn. Máy của người bạn kia thậm chí cũng có thể đang mang đúng địa chỉ `192.168.1.10` trong nhà họ.',
      },
      {
        myth: 'IP Public nhà tôi luôn cố định mãi mãi.',
        truth:
          'Đa số gói mạng gia đình dùng **IP động** (Dynamic IP) — mỗi lần tắt mở modem hoặc sau vài ngày, nhà mạng cấp một IP Public khác. Doanh nghiệp muốn IP cố định phải mua gói **IP tĩnh** (Static IP).',
      },
    ],
    references: [
      { label: 'RFC 1918 — Address Allocation for Private Internets', url: 'https://datatracker.ietf.org/doc/html/rfc1918' },
      { label: 'RFC 8200 — IPv6 Specification', url: 'https://datatracker.ietf.org/doc/html/rfc8200' },
    ],
  },
  realWorld: [
    {
      app: 'Camera an ninh ở nhà (Ezviz, Imou)',
      tag: 'Vượt NAT',
      title: 'Vì sao camera cắm ở nhà vẫn xem được từ 4G ngoài đường?',
      story:
        'Camera nhà bạn chỉ có IP Private (ví dụ `192.168.1.50`) nằm sau `NAT`, nên điện thoại ngoài đường không thể tự gọi thẳng vào. Hãng giải quyết bằng cách để camera **chủ động mở kết nối ra server cloud của hãng**, rồi điện thoại của bạn cũng nối tới server đó (hoặc dùng kỹ thuật đục lỗ NAT — sẽ học ở bài WebRTC 5.4).',
      takeaway: 'Hiểu NAT giải thích ngay vì sao phần lớn thiết bị IoT đều cần server trung gian.',
    },
    {
      app: 'Chơi game / Web chặn IP',
      tag: 'CGNAT',
      title: 'Vì sao quán nét hoặc mạng 4G đôi khi bị web báo "quá nhiều yêu cầu từ IP này"?',
      story:
        'Cả 50 máy trong quán nét cùng đi qua một Router `NAT` nên bên ngoài chỉ thấy **1 địa chỉ IP Public duy nhất**. Nếu 1 người spam request, hệ thống bảo mật của web sẽ thấy toàn bộ IP đó đáng ngờ và bắt cả quán giải CAPTCHA.',
      takeaway: 'Một IP Public không đồng nghĩa với một người dùng duy nhất.',
    },
  ],
  lab: {
    summary: 'Tự kiểm tra IP Private, Default Gateway và so sánh với IP Public thực tế của đường truyền nhà bạn.',
    tools: ['PowerShell', 'ipconfig', 'curl.exe'],
    steps: [
      {
        title: 'Xem IP Private và Default Gateway trên máy Windows',
        instruction: 'Chạy `ipconfig` và tìm mục Wi-Fi (hoặc Ethernet) đang kết nối.',
        command: 'ipconfig',
        expectedOutput: 'IPv4 Address. . . . . . . . . . . : 192.168.1.x\nSubnet Mask . . . . . . . . . . . : 255.255.255.0\nDefault Gateway . . . . . . . . . : 192.168.1.1',
      },
      {
        title: 'Xem IP Public mà thế giới nhìn thấy',
        instruction: 'Gọi dịch vụ `ifconfig.me` bằng `curl.exe` để server ngoài Internet đọc lại IP nguồn của bạn.',
        command: 'curl.exe https://ifconfig.me',
        expectedOutput: '113.190.xx.xx (hoặc địa chỉ IPv6 của nhà mạng)',
        tip: 'So sánh 2 kết quả: máy bạn tự thấy mình là `192.168.x.x`, còn Internet thấy bạn là IP Public của Router!',
      },
      {
        title: 'Thử ping chính mình (localhost)',
        instruction: 'Ping `127.0.0.1` và để ý thời gian phản hồi `<1ms`.',
        command: 'ping -n 3 127.0.0.1',
        expectedOutput: 'Reply from 127.0.0.1: bytes=32 time<1ms TTL=128',
      },
    ],
    reflectionQuestions: [
      'Dải `192.168.1.0/24` có bao nhiêu địa chỉ IP cấp được cho thiết bị? Còn `10.0.0.0/16` thì sao?',
      'Nếu bạn chạy một web server trên `127.0.0.1:3000`, điện thoại dùng chung Wi-Fi có truy cập được vào máy bạn không? Tại sao?',
    ],
  },
  quiz: [
    {
      id: 'm1-02-q1',
      kind: 'single',
      prompt: 'Địa chỉ nào sau đây là **IP Private** (chỉ dùng trong mạng nội bộ)?',
      options: ['8.8.8.8', '192.168.1.25', '142.250.199.78', '1.1.1.1'],
      correctIndex: 1,
      explanation: '`192.168.0.0/16` là một trong 3 dải IP Private theo RFC 1918.',
    },
    {
      id: 'm1-02-q2',
      kind: 'single',
      prompt: 'Chức năng chính của `NAT` trên Router Wi-Fi gia đình là gì?',
      options: [
        'Tăng tốc độ CPU của laptop',
        'Dịch giữa nhiều IP Private trong nhà và 1 địa chỉ IP Public dùng chung ra Internet',
        'Chuyển tên miền thành địa chỉ IP',
        'Mã hóa toàn bộ mật khẩu trình duyệt',
      ],
      correctIndex: 1,
      explanation: 'NAT (Network Address Translation) giúp cả gia đình chia sẻ 1 IP Public nhờ thay đổi địa chỉ nguồn/đích và ghi nhớ bảng ánh xạ port.',
    },
    {
      id: 'm1-02-q3',
      kind: 'single',
      prompt: 'Mạng `192.168.1.0/24` cấp được tối đa bao nhiêu địa chỉ IP cho các thiết bị (host)?',
      options: ['24 thiết bị', '254 thiết bị', '256 thiết bị', '65.534 thiết bị'],
      correctIndex: 1,
      explanation: '8 bit cuối cho 2⁸ = 256 địa chỉ, trừ 2 địa chỉ đặc biệt (.0 mạng và .255 broadcast) còn lại 254.',
    },
    {
      id: 'm1-02-q4',
      kind: 'incident',
      context: 'Bạn chạy web thử nghiệm trên laptop tại `http://127.0.0.1:5173`. Bạn mở điện thoại đang bắt chung Wi-Fi nhà, gõ `http://127.0.0.1:5173` thì báo "Connection refused".',
      prompt: 'Vì sao điện thoại không vào được?',
      options: [
        'Vì điện thoại không hỗ trợ HTTP',
        'Vì `127.0.0.1` trên điện thoại trỏ về chính chiếc điện thoại đó, không phải laptop của bạn',
        'Vì cổng 5173 bị cấm trên điện thoại',
        'Vì cần phải có IPv6 mới vào được',
      ],
      correctIndex: 1,
      explanation: '`127.0.0.1` luôn là loopback của chính thiết bị đang gõ. Muốn vào từ điện thoại, server trên laptop phải bind `0.0.0.0` và điện thoại gõ IP LAN của laptop (ví dụ `192.168.1.10:5173`).',
    },
    {
      id: 'm1-02-q5',
      kind: 'single',
      prompt: 'Giao thức nào tự động cấp IP Private, Subnet Mask và Gateway cho điện thoại ngay khi bạn bấm kết nối Wi-Fi?',
      options: ['DNS', 'DHCP', 'HTTP', 'SMTP'],
      correctIndex: 1,
      explanation: 'DHCP (Dynamic Host Configuration Protocol) tự động cấp cấu hình mạng cho thiết bị mới tham gia LAN.',
    },
  ],
  interview: [
    {
      question: 'Giải thích khác biệt giữa lắng nghe trên `127.0.0.1` và `0.0.0.0` khi chạy server.',
      answer:
        'Bind vào `127.0.0.1` chỉ nhận kết nối từ chính máy cục bộ (an toàn khi dev). Bind vào `0.0.0.0` nghĩa là lắng nghe trên **tất cả** các card mạng của máy đó (bao gồm cả IP LAN và IP Public), cho phép máy khác kết nối vào.',
    },
  ],
  deliverable: {
    title: 'Thiết kế quy hoạch dải IP & Phân tích lỗi NAT cho hệ thống doanh nghiệp',
    brief: `Một công ty có 3 phòng ban cần tách mạng nội bộ: Văn phòng (180 máy), Server nội bộ (40 máy), và Wi-Fi Khách (200 máy).
1) Đề xuất 3 dải CIDR thuộc nhóm IP Private không trùng nhau và KHÔNG dùng \`192.168.1.0/24\`. Giải thích vì sao tránh \`192.168.1.0/24\`.
2) Một nhân viên chạy web dev ở \`127.0.0.1:3000\` muốn đồng nghiệp ngồi bàn bên cạnh xem thử. Cần sửa những gì?`,
    rubric: [
      '30% 3 dải CIDR đúng chuẩn RFC 1918, đủ số lượng host (≥ 180, 40, 200) và không chồng lấn',
      '25% Giải thích được lý do tránh 192.168.1.0/24 (xung đột định tuyến khi nhân viên dùng VPN từ Wi-Fi nhà)',
      '25% Chỉ đúng 2 việc để đồng nghiệp truy cập: bind server 0.0.0.0 + mở Windows Firewall cổng 3000 + đưa IP LAN',
      '20% Trình bày rõ ràng, có tính toán số host khả dụng',
    ],
    sampleSolution: `1) Quy hoạch CIDR đề xuất (dùng nhánh 10.20.x.x):
- Văn phòng: \`10.20.1.0/24\` (254 host — đủ cho 180 máy + dự phòng)
- Server nội bộ: \`10.20.2.0/26\` (62 host — gọn, dễ viết luật firewall) hoặc \`10.20.2.0/24\`
- Wi-Fi Khách: \`10.20.10.0/23\` (510 host — đủ cho 200+ khách giờ cao điểm)
*Vì sao tránh \`192.168.1.0/24\`?* Đa số router ở nhà nhân viên dùng đúng dải này. Khi nhân viên ở nhà bật VPN công ty, máy tính bị bối rối không biết \`192.168.1.x\` đi ra router nhà hay đi vào VPN công ty.

2) Để đồng nghiệp xem web dev:
- Đổi cấu hình server từ \`127.0.0.1\` sang \`0.0.0.0\` (lắng nghe cả card LAN).
- Cho phép cổng \`3000\` qua Windows Defender Firewall (mạng Private).
- Gửi IP LAN máy mình (lấy từ \`ipconfig\`, ví dụ \`http://10.20.1.45:3000\`).`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao IPv6 đã ra đời từ năm 1998 nhưng gần 30 năm sau Internet vẫn chưa bỏ được IPv4?',
      expectedPoints: 'IPv6 không tương thích ngược trực tiếp với IPv4; chi phí nâng cấp hàng trăm triệu router/thiết bị/phần mềm cũ rất lớn; và NAT đã "câu giờ" quá tốt cho IPv4 nên hiện tại Internet chạy song song Dual-Stack (cả IPv4 lẫn IPv6).',
    },
    {
      role: 'Security Lead',
      question: 'Có người nói "Chỉ cần bật NAT là không cần Firewall nữa vì bên ngoài không gọi vào được". Bạn đồng ý không?',
      expectedPoints: 'KHÔNG đồng ý! NAT chỉ chặn kết nối mới từ ngoài vào (một tác dụng phụ), hoàn toàn không kiểm soát kết nối từ trong ra (như mã độc/ransomware trên máy nhân viên tự kết nối ra server hacker), và không kiểm tra nội dung gói tin.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Ứng dụng của bạn đọc `req.ip` thấy mọi khách hàng đều có chung 1 IP `10.0.1.5`. Chuyện gì đang xảy ra?',
      expectedPoints: 'Ứng dụng đang đứng sau một Reverse Proxy / Load Balancer có IP nội bộ `10.0.1.5`. Muốn lấy IP thật của khách phải cấu hình tin cậy proxy và đọc header `X-Forwarded-For` (hoặc `Forwarded`).',
    },
  ],
};

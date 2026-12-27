import type { Lesson } from '../../types';

export const m1_02_ip_subnet_nat: Lesson = {
  slug: 'm1-02-ip-subnet-nat',
  module: 1,
  order: 2,
  code: '1.2',
  title: 'Địa chỉ IP, Subnet & NAT',
  subtitle: 'Hiểu vì sao hàng chục tỷ thiết bị vẫn dùng được IPv4 nhờ IP Private, NAT/PAT ở Router nhà bạn, localhost, ký hiệu CIDR và IPv6.',
  minutes: 18,
  level: 'beginner',
  simulator: 'nat-cidr',
  practicalGoal: {
    goal: 'Giúp bạn đọc hiểu địa chỉ IPv4/IPv6 và ký hiệu Subnet/CIDR, phân biệt rõ IP Public với IP Private và localhost, đồng thời hiểu tận gốc cơ chế NAT để tự xử lý lỗi kết nối LAN, điện thoại không vào được server dev và chặn nhầm IP trên production.',
    applications: [
      {
        situation: 'Chạy web dev trên laptop (`localhost:5173`) và muốn mở thử trên điện thoại bắt chung Wi-Fi',
        howYouUseIt: 'Biết `127.0.0.1` chỉ là loopback nội máy; đổi server sang lắng nghe `0.0.0.0`, xem IP Private bằng `ipconfig` rồi mở `http://192.168.1.x:5173` trên điện thoại.',
      },
      {
        situation: 'Cấu hình luật tường lửa (Firewall / Security Group) hoặc chia mạng VPC trên AWS/Cloud',
        howYouUseIt: 'Đọc và tính chính xác phạm vi mạng từ ký hiệu CIDR (`/24` = 254 máy, `/26` = 62 máy, `/32` = đúng 1 IP cố định) mà không sợ mở nhầm `0.0.0.0/0` cho cả thế giới.',
      },
      {
        situation: 'Thiết kế hệ thống chống spam (Rate Limiting) hoặc phân tích log truy cập thực tế',
        howYouUseIt: 'Không bao giờ đánh đồng "1 IP Public = 1 người dùng" vì hiểu hàng trăm nhân viên văn phòng hoặc người dùng 4G CGNAT dùng chung 1 IP Public.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'DevOps / Cloud', 'QA / IT Support'],
  },
  outcomes: [
    'Hiểu cấu trúc IPv4 (32 bit, 4 số 0–255) và vì sao thế giới cần IPv6 (128 bit)',
    'Phân biệt chính xác IP Public, 3 dải IP Private (RFC 1918), CGNAT và `localhost` (`127.0.0.1`)',
    'Giải thích từng bước cách `Router` chạy `NAT` / `PAT` để cả gia đình dùng chung 1 địa chỉ IP Public',
    'Tính nhanh số lượng thiết bị khả dụng từ ký hiệu Subnet / `CIDR` phổ biến (`/24`, `/26`, `/16`, `/32`)',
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
      title: 'Bước 1: Vấn đề lớn — IPv4 chỉ có 4,3 tỷ địa chỉ cho hơn 20 tỷ thiết bị!',
      shortTitle: 'Cạn kiệt IPv4',
      phase: 'problem',
      body: 'Mọi thiết bị muốn trao đổi gói tin trên Internet đều cần một "số nhà" duy nhất gọi là **địa chỉ IP**. Khi Internet mới ra đời thập niên 1980, các kỹ sư chọn chuẩn `IPv4` dài 32 bit — tức tối đa **2³² ≈ 4,3 tỷ** địa chỉ. Ngày nay thế giới có hơn 20 tỷ điện thoại, laptop, camera, tivi thông minh nên kho IPv4 đã cạn sạch từ nhiều năm trước.',
      visibleNodes: ['laptop', 'phone', 'server'],
      highlight: ['laptop', 'phone'],
      packets: [
        { from: 'laptop', to: 'server', type: 'error', label: 'Xin cấp IP Public → HẾT KHO IPv4!' },
      ],
      metrics: { 'Tổng IPv4': '4,3 tỷ (2³²)', 'Thiết bị toàn cầu': '> 20 tỷ' },
    },
    {
      title: 'Bước 2: Đọc hiểu một địa chỉ IPv4 gồm 4 con số nhỏ hơn 256',
      shortTitle: 'Cấu trúc IPv4',
      phase: 'setup',
      body: 'Máy tính lưu IPv4 dưới dạng 32 số nhị phân `0` và `1`. Để con người đọc được, người ta chia 32 bit thành **4 nhóm 8 bit** (gọi là 4 octet), ngăn bằng dấu chấm — ví dụ `192.168.1.10`. Vì 8 bit có đúng **2⁸ = 256** tổ hợp (từ `0` đến `255`), một địa chỉ IPv4 hợp lệ không bao giờ chứa số lớn hơn `255`.',
      visibleNodes: ['laptop', 'server'],
      highlight: ['laptop'],
      packets: [
        { from: 'laptop', to: 'server', type: 'request', label: '192.168.1.10 → 143.92.73.10' },
      ],
      metrics: { 'Độ dài IPv4': '32 bit (4 × 8 bit)', 'Giá trị mỗi số': '0 – 255' },
    },
    {
      title: 'Bước 3: Giải pháp 1 — IP Private cho mạng trong nhà + DHCP tự cấp',
      shortTitle: 'IP Private',
      phase: 'setup',
      body: 'Để tiết kiệm IPv4, Internet quy ước các dải **IP Private** (như `192.168.1.x`) chỉ dùng bên trong mạng cục bộ (`LAN`). Ngay khi bạn bấm nối Wi-Fi, dịch vụ **`DHCP`** trên Router nhà tự động phát cho Laptop số `.10` và Điện thoại số `.11`. Nhà bạn và nhà hàng xóm đều dùng trùng `192.168.1.10` mà hoàn toàn không đụng nhau!',
      visibleNodes: ['laptop', 'phone', 'router'],
      highlight: ['router'],
      packets: [
        { from: 'router', to: 'laptop', type: 'event', label: 'DHCP cấp .10' },
        { from: 'router', to: 'phone', type: 'event', label: 'DHCP cấp .11' },
      ],
      metrics: { 'Dải nhà phổ biến': '192.168.1.0/24', 'Cấp tự động bởi': 'DHCP' },
      callouts: [
        {
          kind: 'myth',
          title: 'Hay hiểu nhầm',
          text: 'Bạn không thể gửi `192.168.1.10` cho bạn bè ở tỉnh khác để họ vào máy bạn! Mọi Router ngoài Internet đều vứt bỏ gói tin mang đích IP Private.',
        },
      ],
    },
    {
      title: 'Bước 4: Giải pháp 2 — NAT đổi địa chỉ khi gói tin bước ra Internet',
      shortTitle: 'NAT chiều đi',
      phase: 'solution',
      body: 'Khi Laptop (`192.168.1.10:51001`) truy cập Shopee, gói tin đi tới `Router` nhà. Lúc này Router chạy **`NAT` (chính xác là `PAT` — đổi cả IP lẫn cổng)**: nó thay địa chỉ nguồn thành **1 IP Public duy nhất** nhà mạng cấp (`113.190.45.2`) kèm cổng `60001`, rồi ghi một dòng vào **Bảng NAT** trong RAM để nhớ `60001` thuộc về Laptop.',
      visibleNodes: ['laptop', 'phone', 'router', 'server'],
      highlight: ['router'],
      packets: [
        { from: 'laptop', to: 'router', type: 'request', label: '192.168.1.10:51001' },
        { from: 'router', to: 'server', type: 'request', label: 'Đổi → 113.190.45.2:60001' },
      ],
      metrics: { 'IP Public cả nhà': 'Chỉ 1 địa chỉ', 'Sổ NAT': '60001 → Laptop' },
      callouts: [
        {
          kind: 'key',
          text: 'Server Shopee ngoài Internet **chỉ nhìn thấy IP Public của Router** (`113.190.45.2`), hoàn toàn không hề biết bên trong nhà bạn có bao nhiêu thiết bị hay IP `192.168.1.10`!',
        },
      ],
    },
    {
      title: 'Bước 5: Khi phản hồi quay về, Router tra Bảng NAT trả đúng thiết bị',
      shortTitle: 'NAT chiều về',
      phase: 'solution',
      body: 'Server Shopee gửi kết quả về `113.190.45.2:60001`. Router nhận gói tin, lập tức lật sổ NAT thấy cổng `60001` là của Laptop (còn `60002` là của Điện thoại). Nó đổi lại địa chỉ đích thành `192.168.1.10:51001` rồi đẩy qua sóng Wi-Fi — cả nhà 10 thiết bị xem web cùng lúc vẫn không bao giờ giao nhầm máy!',
      visibleNodes: ['laptop', 'phone', 'router', 'server'],
      highlight: ['router', 'laptop'],
      packets: [
        { from: 'server', to: 'router', type: 'response', label: 'Về 113.190.45.2:60001' },
        { from: 'router', to: 'laptop', type: 'response', label: 'Trả → 192.168.1.10' },
      ],
      metrics: { 'Độ chính xác': '100% đúng máy', 'Chia sẻ cổng': 'Tối đa ~64.000 phiên' },
    },
    {
      title: 'Bước 6: Hệ quả bất ngờ của NAT — Bên ngoài không tự gọi vào máy bạn được!',
      shortTitle: 'Chiều từ ngoài',
      phase: 'problem',
      body: 'Điều gì xảy ra nếu một người lạ (hoặc chính bạn đang dùng 4G ngoài đường) đột nhiên gửi gói tin vào `113.190.45.2` mà trước đó máy trong nhà chưa từng hỏi họ? Router tra Bảng NAT thấy **không có dòng nào khớp** nên vứt bỏ gói tin ngay ở cửa! Vì vậy muốn xem camera ở nhà từ xa phải dùng **Port Forwarding** hoặc đi qua máy chủ cloud trung gian của hãng.',
      visibleNodes: ['laptop', 'router', 'server'],
      highlight: ['router'],
      packets: [{ from: 'server', to: 'router', type: 'lost', label: 'Không có trong sổ NAT → Chặn!' }],
      metrics: { 'Tác dụng phụ': 'Chặn kết nối lạ từ ngoài', 'Giải pháp mở': 'Port Forwarding / Tunnel' },
      callouts: [
        {
          kind: 'good',
          text: 'Đây là lý do các thiết bị IoT (camera Ezviz, ổ cắm thông minh) luôn chủ động mở kết nối **từ trong nhà đi ra** cloud của hãng để tự tạo dòng trong bảng NAT!',
        },
      ],
    },
    {
      title: 'Bước 7: Địa chỉ đặc biệt — localhost (`127.0.0.1`) chỉ nói chuyện với chính mình',
      shortTitle: 'localhost',
      phase: 'setup',
      body: 'Khi bạn tự lập trình web trên laptop và mở `http://localhost:3000`, tên `localhost` tương đương IPv4 **`127.0.0.1`** (hoặc IPv6 `::1`). Đây là địa chỉ **Loopback**: gói tin quay vòng thẳng trong bộ nhớ hệ điều hành Windows, không hề bước ra card Wi-Fi hay Router nên tốc độ phản hồi luôn `< 1 ms` và hoạt động ngay cả khi tắt Wi-Fi.',
      visibleNodes: ['laptop'],
      highlight: ['laptop'],
      packets: [],
      metrics: { 'Loopback IPv4': '127.0.0.1', 'Loopback IPv6': '::1' },
    },
    {
      title: 'Bước 8: Đọc nhanh ký hiệu Subnet / CIDR (ví dụ `192.168.1.0/24`)',
      shortTitle: 'Subnet / CIDR',
      phase: 'solution',
      body: 'Trong `192.168.1.0/24`, con số `/24` cho biết **24 bit đầu tiên là tên mạng cố định** (`192.168.1`), chỉ còn `32 - 24 = 8` bit cuối dành để đặt số cho thiết bị (2⁸ = 256 địa chỉ). Trừ `.0` (tên mạng) và `.255` (gửi đồng loạt Broadcast), mạng `/24` cấp được đúng **254 thiết bị** — vừa đẹp cho mạng gia đình hoặc một văn phòng nhỏ.',
      visibleNodes: ['laptop', 'phone', 'router'],
      highlight: ['router'],
      packets: [
        { from: 'laptop', to: 'router', type: 'event', label: 'Cùng mạng /24' },
        { from: 'phone', to: 'router', type: 'event', label: 'Tối đa 254 máy' },
      ],
      metrics: { '/24 dùng được': '254 máy', '/32 nghĩa là': 'Đúng 1 IP duy nhất' },
      callouts: [
        {
          kind: 'changed',
          text: 'Quy tắc vàng: Số sau dấu `/` càng **LỚN** thì mạng càng **NHỎ**! (`/32` = 1 máy, `/24` = 254 máy, `/16` = 65.534 máy).',
        },
      ],
    },
    {
      title: 'Bước 9: Tương lai dài hạn — IPv6 với 3,4 × 10³⁸ địa chỉ',
      shortTitle: 'IPv6 & Tóm tắt',
      phase: 'recap',
      body: '`NAT` chỉ là giải pháp "câu giờ" thiên tài cho IPv4. Lời giải vĩnh viễn là **`IPv6`** dài **128 bit** (ví dụ `2404:6800:4005:81b::200e`), tạo ra **3,4 × 10³⁸** địa chỉ — đủ cấp IP Public riêng cho từng hạt cát trên Trái Đất! Việt Nam hiện nằm trong top 10 quốc gia có tỷ lệ triển khai IPv6 cao nhất thế giới (hơn 60% lưu lượng chạy song song IPv4 & IPv6).',
      visibleNodes: ['laptop', 'phone', 'router', 'server'],
      packets: [
        { from: 'phone', to: 'router', type: 'request', label: 'LAN IPv4 / IPv6' },
        { from: 'router', to: 'server', type: 'request', label: 'Dual-Stack ra Internet' },
      ],
      metrics: { 'IPv6': '128 bit (hệ Hex)', 'Thực tế VN': 'Chạy song song Dual-Stack' },
    },
  ],
  theory: {
    intro:
      'Địa chỉ IP là "số nhà" của mọi thiết bị trên Internet. Nghe tới loạt thuật ngữ như `IPv4`, `IP Private`, `Subnet`, `CIDR`, `NAT`, `CGNAT` hay `localhost` có vẻ rối rắm — nhưng chỉ cần hình dung **một tòa chung cư có bác bảo vệ lễ tân**, bạn sẽ nắm sạch bản chất trong 1 phút!',
    beginnerAnalogy: {
      headline: 'IP Public là địa chỉ tòa chung cư, IP Private là số phòng, còn NAT là bác bảo vệ lễ tân!',
      story:
        'Hãy tưởng tượng gia đình bạn sống trong một **tòa chung cư ở mặt tiền đường số `113.190.45.2`** (đó là **IP Public** duy nhất mà cả thế giới ngoài đường nhìn thấy).\n- Bên trong tòa nhà có các căn hộ **Phòng 10** (Laptop: `192.168.1.10`) và **Phòng 11** (Điện thoại: `192.168.1.11`). Tòa chung cư của nhà hàng xóm cũng có Phòng 10 và Phòng 11 mà chẳng sao cả, vì số phòng đó chỉ có tác dụng trong nội bộ từng tòa (**IP Private**).\n- Khi Phòng 10 đặt hàng Shopee, không thể ghi địa chỉ ngoài đường là "Phòng 10" vì shipper không biết chung cư nào! Thế là **bác bảo vệ lễ tân ở sảnh (`Router NAT`)** ghi vào sổ: *"Đơn mã #60001 là của Phòng 10"*, rồi ghi địa chỉ giao hàng là **mặt tiền `113.190.45.2` (mã #60001)**.\n- Khi shipper giao hàng tới mặt tiền, bác bảo vệ lật sổ thấy `#60001` → mang thẳng lên Phòng 10! Còn nếu một người lạ tự dưng đứng ngoài sảnh đòi vào mà **không có tên trong sổ**, bác bảo vệ chặn ngay ở cửa!',
      mapping: [
        {
          realLife: 'Địa chỉ mặt tiền duy nhất của tòa chung cư',
          techConcept: 'IP Public (`113.190.45.2`)',
          meaning: 'Địa chỉ thật trên bản đồ Internet mà nhà mạng cấp cho Router nhà bạn — toàn thế giới nhìn thấy con số này.',
        },
        {
          realLife: 'Số căn hộ bên trong tòa nhà (Phòng 10, Phòng 11)',
          techConcept: 'IP Private (`192.168.1.10`)',
          meaning: 'Địa chỉ nội bộ chỉ có ý nghĩa trong Wi-Fi nhà bạn; hàng triệu gia đình khác dùng trùng số này vẫn bình thường.',
        },
        {
          realLife: 'Bác bảo vệ lễ tân ghi sổ nhận hàng giùm cả tòa nhà',
          techConcept: '`NAT` / `PAT` ở Router',
          meaning: 'Thay IP+Port nội bộ thành IP Public+Port mới khi đi ra, và tra sổ trả đúng máy khi phản hồi quay về.',
        },
        {
          realLife: 'Quản lý tòa nhà tự động phát số phòng cho khách mới tới',
          techConcept: '`DHCP`',
          meaning: 'Tự động cấp IP Private, Subnet Mask, Default Gateway và DNS ngay khi điện thoại bấm nối Wi-Fi.',
        },
        {
          realLife: 'Tự dán giấy nhớ lên cửa tủ lạnh ngay trong phòng mình',
          techConcept: '`localhost` (`127.0.0.1`)',
          meaning: 'Địa chỉ tự nói chuyện với chính máy tính của bạn, không bao giờ bước chân ra ngoài hành lang hay Internet.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Ba dải IP Private chuẩn (RFC 1918) và dải đặc biệt bạn phải thuộc lòng',
        paragraphs: [
          'Tổ chức chuẩn Internet (IETF) dành riêng 3 dải IPv4 để bất kỳ gia đình, công ty hay hệ thống Docker/Cloud nào cũng được quyền dùng miễn phí cho mạng nội bộ. Mọi `Router` ngoài Internet công cộng được lập trình để **không bao giờ định tuyến** các dải này:',
        ],
        table: {
          headers: ['Dải CIDR', 'Phạm vi địa chỉ', 'Tên gọi & Nơi thường gặp'],
          rows: [
            ['`10.0.0.0/8`', '10.0.0.0 – 10.255.255.255', 'Private lớn (~16,7 triệu IP): Doanh nghiệp lớn, AWS/GCP VPC, Kubernetes'],
            ['`172.16.0.0/12`', '172.16.0.0 – 172.31.255.255', 'Private vừa (~1 triệu IP): Công ty tầm trung, mạng cầu mặc định của Docker'],
            ['`192.168.0.0/16`', '192.168.0.0 – 192.168.255.255', 'Private nhỏ (~65.536 IP): Router Wi-Fi gia đình (`192.168.1.x`, `192.168.0.x`)'],
            ['`127.0.0.0/8`', '127.0.0.1 – 127.255.255.254', 'Loopback (`localhost`): Tự nói chuyện nội máy, không qua card mạng'],
            ['`100.64.0.0/10`', '100.64.0.0 – 100.127.255.255', 'CGNAT (RFC 6598): Dùng giữa nhà mạng ISP và hộ gia đình khi thiếu IPv4'],
          ],
        },
      },
      {
        heading: '2. Cách tính nhanh Subnet / CIDR không cần thuộc lòng bảng nhị phân',
        paragraphs: [
          'Ký hiệu `CIDR` (ví dụ `192.168.1.0/24`) dùng một số sau dấu `/` (gọi là **Prefix Length**) để tách phần **Mạng (Network)** và phần **Thiết bị (Host)**. Công thức duy nhất bạn cần nhớ cho cả sự nghiệp là:',
          '**Số IP tổng cộng = 2^(32 - prefix)**, và **Số thiết bị dùng được = 2^(32 - prefix) - 2** (trừ đi địa chỉ đầu tiên làm tên mạng và địa chỉ cuối cùng làm Broadcast). Ví dụ với `/26`: còn `32 - 26 = 6` bit → tổng `2⁶ = 64` IP → dùng được `64 - 2 = 62` thiết bị.',
        ],
        table: {
          headers: ['CIDR', 'Subnet Mask', 'Bit còn lại', 'Tổng IP', 'Thiết bị dùng được & Ứng dụng'],
          rows: [
            ['`/32`', '255.255.255.255', '0 bit', '1', 'Đúng 1 IP duy nhất (viết luật Firewall mở riêng cho IP văn phòng)'],
            ['`/30`', '255.255.255.252', '2 bit', '4', '2 thiết bị (đường nối điểm-điểm giữa 2 Router)'],
            ['`/26`', '255.255.255.192', '6 bit', '64', '62 thiết bị (mạng con nhỏ chứa cụm Database/Server)'],
            ['`/24`', '255.255.255.0', '8 bit', '256', '254 thiết bị (mạng Wi-Fi nhà, văn phòng nhỏ)'],
            ['`/16`', '255.255.0.0', '16 bit', '65.536', '65.534 thiết bị (cả một cụm VPC trên AWS/Azure)'],
          ],
        },
      },
      {
        heading: '3. Bên trong RAM của Router: Bảng NAT (PAT — Port Address Translation)',
        paragraphs: [
          'Điều gì xảy ra nếu cả Laptop (`192.168.1.10`) và Điện thoại (`192.168.1.11`) đều ngẫu nhiên chọn trùng cổng nguồn `51001` khi cùng vào `shopee.vn:443`? Router nhà bạn không chỉ đổi địa chỉ IP mà còn **đổi luôn số cổng nguồn ở mặt WAN** — kỹ thuật này gọi là **PAT (Port Address Translation)** hay **NAPT**:',
        ],
        code: {
          language: 'text',
          caption: 'Bảng ánh xạ NAT/PAT được Router tự tạo và xóa sau khi hết thời gian chờ (idle timeout)',
          content: `Nguồn nội bộ (LAN)     →  Nguồn ra ngoài (WAN)     →  Đích (Internet)
192.168.1.10:51001     →  113.190.45.2:60001       →  143.92.73.10:443  (Laptop)
192.168.1.11:51001     →  113.190.45.2:60002       →  143.92.73.10:443  (Điện thoại)
                          ▲ Đổi 51001 → 60002 để không đụng Laptop!

Khi gói trả về tới 113.190.45.2:60002 → Router tra bảng → đổi đích thành 192.168.1.11:51001`,
        },
      },
      {
        heading: '4. Hiểu nhanh IPv6 và khác biệt giữa 127.0.0.1 với 0.0.0.0',
        paragraphs: [
          'Địa chỉ `IPv6` dài 128 bit, viết bằng 8 nhóm ký tự hệ thập lục phân (Hex 0–9, a–f), ví dụ `2001:0db8:0000:0000:0000:0000:0000:0001` và được rút gọn các nhóm số `0` liên tiếp bằng dấu `::` thành `2001:db8::1`. Loopback của IPv6 gọn chỉ còn `::1`. Với IPv6, mỗi thiết bị có thể sở hữu IP Public riêng mà không cần qua NAT phức tạp (dù Firewall vẫn chặn kết nối lạ từ ngoài vào).',
          'Một cặp địa chỉ nữa khiến rất nhiều lập trình viên mới bối rối là **`127.0.0.1`** vs **`0.0.0.0`** khi khởi động server:',
        ],
        bullets: [
          '**Lắng nghe (bind) trên `127.0.0.1`:** Server chỉ mở cửa tiếp nhận yêu cầu từ chính máy tính đó — an toàn tuyệt đối khi phát triển cục bộ hoặc cho Database nội bộ.',
          '**Lắng nghe (bind) trên `0.0.0.0`:** Nghĩa là "nghe trên TẤT CẢ các card mạng của máy" (cả `127.0.0.1`, cả IP Wi-Fi `192.168.1.10`, cả IP mạng dây). Bắt buộc dùng khi muốn điện thoại chung Wi-Fi hoặc container Docker bên ngoài truy cập vào!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Double NAT / CGNAT (Nhà mạng gom nhiều hộ chung 1 IP Public)',
        scenario: 'Tại Việt Nam, nhiều gói cước 4G và FTTH gia đình dùng **CGNAT (Carrier-Grade NAT)**: cổng WAN của Router nhà bạn không nhận IP Public thật mà nhận IP trong dải `100.64.x.x` của nhà mạng, rồi Router lớn của nhà mạng lại NAT thêm 1 tầng nữa ra Internet.',
        impact: 'Dù bạn mở Port Forwarding trên Router nhà chuẩn xác 100%, bên ngoài vẫn KHÔNG THỂ truy cập vào camera hay server tự dựng ở nhà.',
        mitigation: 'So sánh IP WAN trong trang quản trị Router với kết quả `curl.exe https://ifconfig.me`. Nếu khác nhau → đang bị CGNAT; giải pháp hiện đại là dùng **Cloudflare Tunnel**, **Tailscale** hoặc liên hệ ISP xin mở IP Public/IPv6.',
      },
      {
        title: 'Tràn bảng NAT (NAT Port Exhaustion) tại văn phòng đông người hoặc Cloud NAT Gateway',
        scenario: 'Một công ty 600 nhân viên dùng chung 1 IP Public, hoặc cụm microservices trên AWS gọi 1 API đối tác qua 1 NAT Gateway duy nhất với hàng chục nghìn kết nối ngắn mỗi phút.',
        impact: 'Hết sạch ~64.000 cổng tạm cho cặp `(IP nguồn, IP đích, Port đích)` khiến kết nối mới bị rớt ngẫu nhiên dù CPU máy chủ chỉ 10%.',
        mitigation: 'Bật HTTP Keep-Alive / Connection Pool để tái sử dụng kết nối, và gán thêm nhiều IP Public (Elastic IP) cho NAT Gateway.',
      },
      {
        title: 'Chặn nhầm hàng trăm khách hàng thật khi Rate-Limit cứng theo IP',
        scenario: 'Hệ thống chống gian lận khóa cứng IP Public nào gửi quá 100 request/phút trong 30 phút.',
        impact: 'Cả một trường đại học, bệnh viện, quán cà phê hoặc một trạm phát sóng 4G CGNAT dùng chung 1 IP Public bị khóa truy cập hàng loạt.',
        mitigation: 'Phân tầng Rate-Limit theo User ID / API Key / Session Token; nếu giới hạn theo IP thì đặt ngưỡng cao hơn hoặc yêu cầu giải CAPTCHA thay vì chặn cứng.',
      },
      {
        title: 'Xung đột dải mạng `192.168.1.0/24` khi nhân viên làm việc từ xa bật VPN',
        scenario: 'Công ty đặt dải mạng máy chủ nội bộ là `192.168.1.0/24`, trùng y hệt dải Wi-Fi mặc định ở nhà nhân viên.',
        impact: 'Khi nhân viên ở nhà bật VPN để vào máy chủ `192.168.1.50`, Windows bị bối rối không biết gửi gói tin ra Router nhà hay chui vào đường hầm VPN công ty → không vào được hệ thống!',
        mitigation: 'Quy hoạch mạng văn phòng và Cloud VPC bằng các nhánh ít đụng độ trong dải `10.x.x.x` (như `10.42.0.0/16`) hoặc `172.20.x.x`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xác định danh tính người dùng từ địa chỉ IP',
        junior: 'Tin rằng "1 IP = 1 người dùng" nên dùng IP để khóa tài khoản gian lận hoặc đếm số người truy cập duy nhất.',
        senior: 'Hiểu rõ 1 IP Public có thể đại diện cho 500 người (văn phòng/CGNAT), còn 1 người bước từ Wi-Fi sang 4G đổi IP liên tục — không bao giờ đồng nhất IP với danh tính người dùng.',
      },
      {
        topic: 'Chia dải mạng VPC trên Cloud (AWS / GCP)',
        junior: 'Tạo đại mạng `/24` cho toàn bộ dự án, 6 tháng sau tăng số lượng container Kubernetes liền hết IP phải đập đi xây lại cả VPC.',
        senior: 'Quy hoạch sẵn VPC `/16` (~65.000 IP), tách riêng Public Subnet (Load Balancer, NAT) và Private Subnet (App, Database) cỡ `/20` hoặc `/22`, tránh xa `192.168.1.0/24`.',
      },
      {
        topic: 'Mở luật tường lửa (Security Group) khi cài đặt server',
        junior: 'Mở luôn `0.0.0.0/0` cho cổng SSH (22) và Database (5432) vì "cho đỡ lỗi kết nối".',
        senior: 'Chỉ mở `0.0.0.0/0` cho đúng cổng Web `80/443`; cổng quản trị chỉ cho phép đúng IP văn phòng dạng `/32` hoặc qua VPN nội bộ.',
      },
    ],
    myths: [
      {
        myth: 'Nếu tôi gửi địa chỉ `192.168.1.10` cho bạn ở tỉnh khác, họ có thể truy cập thẳng vào máy tôi.',
        truth:
          'Không thể! `192.168.1.10` là IP Private chỉ có ý nghĩa trong mạng Wi-Fi nhà bạn. Máy của người bạn kia thậm chí cũng có thể đang mang đúng địa chỉ `192.168.1.10` trong nhà họ.',
      },
      {
        myth: 'IP Public nhà tôi luôn cố định mãi mãi từ lúc lắp mạng.',
        truth:
          'Đa số gói mạng gia đình dùng **IP động (Dynamic IP)** — mỗi lần tắt mở modem hoặc sau vài ngày, nhà mạng cấp một IP Public khác. Doanh nghiệp muốn IP cố định phải đăng ký gói **IP tĩnh (Static IP)**.',
      },
      {
        myth: 'Chỉ cần đứng sau Router NAT là máy tính an toàn tuyệt đối, không cần Firewall nữa.',
        truth:
          'Sai! NAT chỉ vô tình chặn kết nối lạ khởi tạo từ bên ngoài vào. Nó hoàn toàn không ngăn mã độc bên trong máy chủ động kết nối ra server hacker, cũng không kiểm tra nội dung độc hại trên các kết nối hợp lệ.',
      },
    ],
    references: [
      { label: 'RFC 1918 — Address Allocation for Private Internets', url: 'https://datatracker.ietf.org/doc/html/rfc1918' },
      { label: 'RFC 6598 — Shared Address Space (CGNAT 100.64.0.0/10)', url: 'https://datatracker.ietf.org/doc/html/rfc6598' },
      { label: 'RFC 8200 — Internet Protocol, Version 6 (IPv6)', url: 'https://datatracker.ietf.org/doc/html/rfc8200' },
      { label: 'Cloudflare Learning — What is a Subnet?', url: 'https://www.cloudflare.com/learning/network-layer/what-is-a-subnet/' },
    ],
  },
  realWorld: [
    {
      app: 'Camera an ninh gia đình (Ezviz, Imou, Viettel Home)',
      tag: 'Vượt NAT',
      title: 'Vì sao camera chỉ có IP `192.168.1.50` sau NAT vẫn xem được mượt mà bằng 4G ngoài đường?',
      story:
        'Camera cắm ở nhà bạn chỉ nhận IP Private từ Router và nằm sau 1–2 lớp NAT (nhà + CGNAT), nên điện thoại ngoài đường không thể tự gọi thẳng vào. Hãng giải quyết bằng cách lập trình cho camera **chủ động mở kết nối đi ra server cloud của hãng** (tạo sẵn đường hầm hợp lệ qua bảng NAT). Khi bạn mở app trên điện thoại, app gọi tới server cloud đó để nhận luồng video — hoặc dùng kỹ thuật đục lỗ NAT (`STUN`/`TURN`, học ở bài WebRTC 5.4).',
      takeaway: 'Hiểu quy tắc "chỉ chiều từ trong ra mới tự tạo dòng NAT" giải thích ngay kiến trúc của hầu hết thiết bị IoT.',
    },
    {
      app: 'Quán cà phê / Mạng 4G & Hệ thống chống bot Shopee, Cloudflare',
      tag: 'CGNAT & Rate-Limit',
      title: 'Vì sao ngồi quán nét hoặc dùng 4G đôi khi bỗng dưng bị web bắt giải CAPTCHA liên tục?',
      story:
        'Cả 80 máy trong một quán nét hoặc hàng nghìn thuê bao 4G của nhà mạng đi qua cùng 1 cụm NAT Gateway nên bên ngoài Internet chỉ thấy **1 vài địa chỉ IP Public dùng chung**. Nếu có 1 người chạy tool săn mã giảm giá hoặc máy dính mã độc spam request, hệ thống bảo mật thấy IP Public đó gửi 500 request/giây liền bật CAPTCHA chặn toàn bộ những người dùng vô tội cùng IP.',
      takeaway: 'Khi làm backend, tuyệt đối không coi IP là khóa định danh duy nhất cho một người dùng.',
    },
    {
      app: 'Mạng di động Việt Nam (Viettel, VNPT, MobiFone)',
      tag: 'IPv6 thực tế',
      title: 'Việt Nam lọt Top 10 thế giới về triển khai IPv6 như thế nào?',
      story:
        'Do lượng thuê bao 4G/5G và cáp quang hộ gia đình tăng quá nhanh trong khi kho IPv4 Việt Nam sở hữu rất hạn chế, các nhà mạng lớn đã triển khai mạnh mẽ **Dual-Stack (IPv4 + IPv6)** trên hơn 60% lưu lượng Internet cả nước. Nếu bạn chạy `curl.exe https://ifconfig.me` hôm nay, rất có thể kết quả trả về là một dãy IPv6 dạng `2402:800:...` thay vì IPv4!',
      takeaway: 'Khi viết code lưu trữ hoặc kiểm tra định dạng IP người dùng trong database, luôn thiết kế cột đủ dài (tối đa 45 ký tự) để hỗ trợ cả IPv6.',
    },
  ],
  lab: {
    summary: 'Thử nghiệm công cụ tính **Subnet / CIDR & NAT** ở phía trên, sau đó dùng `ipconfig`, `curl.exe` và `ping` trên Windows PowerShell để tự soi IP Private, Default Gateway, IP Public và loopback của chính máy bạn.',
    tools: ['PowerShell', 'ipconfig', 'curl.exe', 'ping'],
    steps: [
      {
        title: 'Bước 1: Xem IP Private, Subnet Mask và Default Gateway trên Windows',
        instruction: 'Chạy `ipconfig` và tìm mục card mạng đang kết nối (`Wi-Fi` hoặc `Ethernet`). Ghi lại 3 dòng: `IPv4 Address`, `Subnet Mask` và `Default Gateway`.',
        command: 'ipconfig',
        expectedOutput: 'Wireless LAN adapter Wi-Fi:\n   IPv4 Address. . . . . . . . . . . : 192.168.1.10\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 192.168.1.1',
        tip: 'Thấy `Subnet Mask: 255.255.255.0` nghĩa là mạng nhà bạn là `/24` (chứa tối đa 254 thiết bị).',
      },
      {
        title: 'Bước 2: Xem IP Public mà thế giới bên ngoài nhìn thấy bạn',
        instruction: 'Dùng `curl.exe` gọi dịch vụ `https://ifconfig.me` (thêm cờ `-4` để xem rõ địa chỉ IPv4 Public của Router nhà bạn).',
        command: 'curl.exe -4 https://ifconfig.me',
        expectedOutput: '113.190.45.2',
        tip: 'Hãy so sánh Bước 1 và Bước 2: máy bạn tự thấy mình là `192.168.1.x`, nhưng cả thế giới ngoài Internet thấy bạn là `113.190.x.x` — đó chính là bằng chứng sống của NAT!',
      },
      {
        title: 'Bước 3: Kiểm tra xem đường truyền nhà bạn đã có IPv6 chưa',
        instruction: 'Gọi `curl.exe https://ifconfig.me` (không ép `-4`) hoặc chạy `ipconfig` để xem máy có nhận địa chỉ IPv6 dạng `2402:...` hay `2001:...` không.',
        command: 'curl.exe https://ifconfig.me',
        expectedOutput: '2402:800:6105:xxxx::1 (hoặc IPv4 nếu mạng chỉ bật IPv4)',
      },
      {
        title: 'Bước 4: Thử ping địa chỉ Loopback `127.0.0.1` (localhost)',
        instruction: 'Chạy `ping -n 3 127.0.0.1` và để ý thời gian phản hồi `time<1ms` vì gói tin không hề đi qua Router hay dây mạng.',
        command: 'ping -n 3 127.0.0.1',
        expectedOutput: 'Pinging 127.0.0.1 with 32 bytes of data:\nReply from 127.0.0.1: bytes=32 time<1ms TTL=128\nReply from 127.0.0.1: bytes=32 time<1ms TTL=128\nReply from 127.0.0.1: bytes=32 time<1ms TTL=128',
      },
    ],
    reflectionQuestions: [
      'Dải `192.168.1.0/24` cấp được tối đa bao nhiêu thiết bị? Còn dải `10.0.0.0/26` thì sao?',
      'Nếu bạn chạy một web server trên `127.0.0.1:3000`, điện thoại đang bắt chung Wi-Fi nhà có vào được không? Bạn cần đổi 2 điểm nào để điện thoại vào được?',
      'Làm sao bạn kiểm tra nhanh xem mạng nhà mình có đang bị nhà mạng bọc thêm lớp CGNAT hay không?',
    ],
  },
  quiz: [
    {
      id: 'm1-02-q1',
      kind: 'single',
      prompt: 'Địa chỉ nào sau đây thuộc nhóm IP Private theo chuẩn RFC 1918 (chỉ dùng trong mạng nội bộ)?',
      options: ['8.8.8.8', '192.168.1.25', '142.250.199.78', '1.1.1.1'],
      correctIndex: 1,
      explanation: '3 dải IP Private chuẩn là `10.0.0.0/8`, `172.16.0.0/12` và `192.168.0.0/16`. Các số `8.8.8.8` (Google), `1.1.1.1` (Cloudflare) và `142.250.199.78` đều là IP Public.',
    },
    {
      id: 'm1-02-q2',
      kind: 'single',
      prompt: 'Chức năng cốt lõi của NAT / PAT trên Router Wi-Fi gia đình là gì?',
      options: [
        'Tự động cấp phát IP Private, Subnet Mask và Default Gateway cho thiết bị mới',
        'Phân giải tên miền web thành địa chỉ IPv4/IPv6 và lưu đệm cho cả mạng LAN',
        'Dịch nhiều IP Private nội bộ sang chung 1 IP Public kèm ánh xạ cổng',
        'Mã hóa toàn bộ gói tin đi qua cổng WAN để nhà mạng ISP không đọc được nội dung',
      ],
      correctIndex: 2,
      explanation: 'NAT/PAT thay IP nguồn Private thành IP Public của Router (kèm cổng duy nhất trong bảng NAT) khi đi ra, và tra bảng đổi ngược lại khi phản hồi quay về.',
    },
    {
      id: 'm1-02-q3',
      kind: 'single',
      prompt: 'Mạng con `10.20.1.0/26` cấp được tối đa bao nhiêu địa chỉ IP sử dụng được cho các thiết bị (host)?',
      options: ['26 thiết bị', '62 thiết bị', '64 thiết bị', '254 thiết bị'],
      correctIndex: 1,
      explanation: 'Số bit host còn lại là `32 - 26 = 6` bit → tổng `2⁶ = 64` địa chỉ. Trừ 2 địa chỉ đặc biệt (địa chỉ mạng `.0` và broadcast `.63`) còn đúng **62** thiết bị.',
    },
    {
      id: 'm1-02-q4',
      kind: 'incident',
      context: 'Bạn chạy web thử nghiệm trên laptop tại `http://127.0.0.1:5173`. Bạn mở điện thoại đang bắt chung Wi-Fi nhà, gõ `http://127.0.0.1:5173` thì trình duyệt báo "Connection refused".',
      prompt: 'Nguyên nhân chính xác nhất là gì?',
      options: [
        '`127.0.0.1` trên điện thoại trỏ về chính điện thoại, không phải laptop',
        'Router Wi-Fi gia đình mặc định chặn mọi lưu lượng HTTP dùng cổng lớn hơn 1024',
        'Trình duyệt di động không cho mở HTTP thường nếu thiếu chứng chỉ SSL/TLS hợp lệ',
        'Điện thoại và laptop khác dải Subnet nên cần mở Port Forwarding trên Router',
      ],
      correctIndex: 0,
      explanation: '`127.0.0.1` luôn là loopback của chính thiết bị đang gõ. Muốn vào từ điện thoại, server trên laptop phải bind `0.0.0.0`, mở Windows Firewall cổng 5173, và điện thoại gõ IP LAN của laptop (ví dụ `http://192.168.1.10:5173`).',
    },
    {
      id: 'm1-02-q5',
      kind: 'incident',
      context: 'Bạn tự cấu hình Port Forwarding cổng 8080 trên Router nhà để bạn bè ngoài Internet vào xem demo web chạy trên máy bàn. Tuy nhiên khi vào trang quản trị Router bạn thấy IP cổng WAN là `100.64.22.15`, trong khi chạy `curl.exe -4 https://ifconfig.me` lại ra `113.190.88.12`.',
      prompt: 'Vì sao bạn bè ngoài Internet vẫn không truy cập được vào máy bạn?',
      options: [
        'Cổng 8080 chỉ dùng cho mạng nội bộ, muốn truy cập từ Internet phải đổi về cổng 80',
        'IP Public của nhà mạng bị đổi động quá nhanh nên bảng định tuyến chưa kịp cập nhật',
        'Server trên máy bàn chỉ hỗ trợ IPv4 trong khi lệnh `curl.exe` trả về IP qua proxy',
        'Đường truyền nằm sau lớp CGNAT của ISP nên không có IP Public riêng',
      ],
      correctIndex: 3,
      explanation: 'Dải `100.64.0.0/10` là dải CGNAT chuẩn (RFC 6598). Vì Router nhà bạn nằm sau thêm 1 lớp NAT của nhà mạng, Port Forwarding tại nhà không có tác dụng — cần dùng Cloudflare Tunnel, Tailscale hoặc yêu cầu ISP cấp IP Public.',
    },
    {
      id: 'm1-02-q6',
      kind: 'single',
      prompt: 'Giao thức nào tự động cấp IP Private, Subnet Mask và Default Gateway cho điện thoại ngay khi bạn kết nối Wi-Fi?',
      options: ['DNS', 'DHCP', 'HTTP', 'ICMP'],
      correctIndex: 1,
      explanation: 'DHCP (Dynamic Host Configuration Protocol) tự động cho thuê cấu hình mạng (IP, Subnet Mask, Gateway, DNS) cho thiết bị mới tham gia mạng LAN.',
    },
  ],
  interview: [
    {
      question: 'Giải thích khác biệt giữa việc chạy server lắng nghe (bind) trên `127.0.0.1` và `0.0.0.0`. Khi nào dùng cái nào?',
      answer:
        'Bind trên `127.0.0.1` chỉ chấp nhận kết nối từ chính máy cục bộ (loopback) — rất an toàn cho môi trường dev cục bộ, Database (PostgreSQL/Redis) hoặc ứng dụng backend đứng sau Nginx trên cùng máy. Bind trên `0.0.0.0` nghĩa là lắng nghe trên **tất cả** giao diện mạng của máy (cả loopback, IP LAN và IP Public) — bắt buộc dùng bên trong Docker container hoặc khi cần máy khác trong mạng kết nối trực tiếp vào.',
    },
    {
      question: 'Vì sao hệ thống chống gian lận hoặc Rate Limiting không nên khóa cứng người dùng chỉ dựa vào địa chỉ IP Public?',
      answer:
        'Vì cơ chế NAT và CGNAT làm phá vỡ giả định "1 IP = 1 người dùng". Hàng trăm nhân viên một công ty, sinh viên một trường đại học hoặc hàng nghìn thuê bao 4G cùng đi ra Internet qua 1 IP Public duy nhất. Chặn cứng theo IP sẽ gây khóa oan hàng loạt khách hàng thật (collateral damage). Giải pháp đúng là giới hạn theo User ID/API Key cho người đã đăng nhập, và dùng tín hiệu kết hợp + CAPTCHA cho người chưa đăng nhập.',
    },
    {
      question: 'Một mạng `10.10.0.0/22` chứa được bao nhiêu thiết bị sử dụng được? Tại sao kiến trúc sư Cloud khuyên tránh dùng `192.168.1.0/24` cho VPC công ty?',
      answer:
        'Với `/22`, số bit host còn lại là `32 - 22 = 10` bit → tổng `2¹⁰ = 1.024` địa chỉ → trừ 2 địa chỉ (mạng & broadcast) còn **1.022 thiết bị** (lưu ý trên AWS/GCP trừ thêm 3 địa chỉ dự phòng của Cloud nên còn 1.019). Ta tránh `192.168.1.0/24` cho VPC/văn phòng vì đây là dải mặc định của hầu hết Router Wi-Fi gia đình; khi nhân viên bật VPN từ nhà sẽ xảy ra xung đột định tuyến giữa mạng nhà và mạng công ty.',
    },
  ],
  deliverable: {
    title: 'Thiết kế quy hoạch dải IP & Phân tích lỗi NAT cho doanh nghiệp',
    brief: `Một công ty có 3 khu vực cần tách mạng nội bộ: Văn phòng (180 máy), Cụm Server nội bộ (40 máy), và Wi-Fi Khách (260 thiết bị giờ cao điểm).
1) Đề xuất 3 dải CIDR thuộc nhóm IP Private không chồng lấn và KHÔNG dùng 192.168.1.0/24. Ghi rõ số host dùng được của từng dải và lý do tránh 192.168.1.0/24.
2) Một lập trình viên chạy web dev ở 127.0.0.1:3000 muốn đồng nghiệp ngồi bàn bên cạnh xem thử. Liệt kê đủ 3 bước cần làm.`,
    rubric: [
      '30% 3 dải CIDR đúng chuẩn RFC 1918, không chồng lấn và đủ sức chứa (≥ 180, ≥ 40, ≥ 260)',
      '25% Giải thích chính xác lý do tránh 192.168.1.0/24 (xung đột định tuyến khi bật VPN từ Wi-Fi nhà)',
      '25% Chỉ đúng 3 bước để đồng nghiệp truy cập: bind 0.0.0.0 + mở Windows Firewall cổng 3000 + gửi IP LAN',
      '20% Tính toán chính xác số host khả dụng theo công thức 2^(32 - prefix) - 2',
    ],
    sampleSolution: `1) Quy hoạch CIDR đề xuất (dùng nhánh Private 10.20.x.x):
- Văn phòng (180 máy): 10.20.1.0/24 → 2^8 - 2 = 254 host (đủ 180 máy + 74 máy dự phòng).
- Cụm Server nội bộ (40 máy): 10.20.2.0/26 → 2^6 - 2 = 62 host (gọn, dễ viết luật Firewall tách biệt).
- Wi-Fi Khách (260 máy): 10.20.4.0/23 → 2^9 - 2 = 510 host (vì /24 chỉ có 254 host nên thiếu cho 260 khách!).
Lý do tránh 192.168.1.0/24: Phần lớn Router Wi-Fi gia đình dùng đúng dải này; khi nhân viên làm việc từ xa bật VPN công ty, máy tính sẽ xung đột định tuyến giữa mạng nhà và mạng văn phòng.

2) 3 bước để đồng nghiệp ngồi bàn bên xem web dev:
- Bước 1: Đổi cấu hình server từ bind 127.0.0.1 sang 0.0.0.0 (lắng nghe trên cả card LAN).
- Bước 2: Cho phép cổng 3000 đi qua Windows Defender Firewall (phạm vi Private Network).
- Bước 3: Chạy ipconfig lấy IP LAN máy mình (ví dụ 10.20.1.45) và gửi đồng nghiệp đường dẫn http://10.20.1.45:3000.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao IPv6 đã ra đời từ năm 1998 nhưng gần 30 năm sau Internet vẫn chưa thể tắt hẳn IPv4?',
      expectedPoints: 'IPv6 không tương thích ngược trực tiếp với IPv4; chi phí nâng cấp hàng trăm triệu thiết bị mạng/phần mềm cũ rất lớn; và NAT/CGNAT đã kéo dài tuổi thọ IPv4 cực hiệu quả nên hiện tại thế giới chạy song song Dual-Stack (IPv4 + IPv6).',
    },
    {
      role: 'Security Lead',
      question: 'Có người nói "Chỉ cần bật NAT là không cần Firewall nữa vì bên ngoài không tự gọi vào được". Bạn đồng ý không?',
      expectedPoints: 'KHÔNG đồng ý! NAT chỉ chặn kết nối mới từ ngoài vào như một tác dụng phụ. Nó hoàn toàn không kiểm soát kết nối đi từ trong ra (như mã độc/ransomware trên máy nhân viên chủ động nối ra máy chủ hacker), không lọc nội dung gói tin, và cũng không bảo vệ khi mạng chuyển sang IPv6.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Ứng dụng backend của bạn đọc `req.ip` trong log thấy 100% khách hàng đều mang chung 1 địa chỉ `10.0.1.5`. Chuyện gì đang xảy ra và sửa thế nào?',
      expectedPoints: 'Ứng dụng đang đứng sau một Reverse Proxy / Load Balancer có IP nội bộ `10.0.1.5` (hoạt động như NAT phía server). Muốn lấy IP thật của khách phải cấu hình `trust proxy` đúng với lớp Load Balancer tin cậy và đọc header `X-Forwarded-For` (hoặc `CF-Connecting-IP` nếu dùng Cloudflare).',
    },
  ],
};

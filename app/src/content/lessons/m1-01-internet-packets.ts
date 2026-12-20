import type { Lesson } from '../../types';

export const m1_01_internet_packets: Lesson = {
  slug: 'm1-01-internet-packets',
  module: 1,
  order: 1,
  code: '1.1',
  title: 'Internet là gì? Client, Server và gói tin',
  subtitle: 'Hiểu Internet là "mạng của các mạng", cơ chế chuyển mạch gói (packet switching) và mô hình 4 lớp TCP/IP.',
  minutes: 14,
  level: 'beginner',
  simulator: 'packet-journey',
  outcomes: [
    'Phân biệt vai trò Client – Server và mô hình Peer-to-Peer',
    'Hiểu vì sao dữ liệu phải chia nhỏ thành Packet (chuyển mạch gói)',
    'Hình dung hành trình gói tin đi qua Router, ISP và cáp quang biển',
    'Nắm 4 lớp của mô hình TCP/IP và khái niệm đóng gói (Encapsulation)',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Máy của bạn', sublabel: 'Client (Hà Nội)', x: 120, y: 230 },
    { id: 'home', kind: 'router', label: 'Router nhà', sublabel: 'Wi-Fi / LAN', x: 320, y: 230 },
    { id: 'isp', kind: 'isp', label: 'ISP Việt Nam', sublabel: 'Viettel / VNPT / FPT', x: 530, y: 140 },
    { id: 'cable', kind: 'router', label: 'Router Quốc tế', sublabel: 'Cáp quang biển APG', x: 720, y: 310 },
    { id: 'server', kind: 'server', label: 'Web Server', sublabel: 'Singapore / Mỹ', x: 890, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'home', label: 'Wi-Fi' },
    { from: 'home', to: 'isp', label: 'Cáp quang FTTH' },
    { from: 'isp', to: 'cable', label: 'Tuyến quốc tế' },
    { from: 'isp', to: 'server', label: 'Tuyến dự phòng', dashed: true },
    { from: 'cable', to: 'server', label: 'Datacenter' },
  ],
  steps: [
    {
      title: 'Internet không phải là "đám mây" vô hình',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Nhiều người nghĩ dữ liệu bay thẳng từ điện thoại lên "đám mây". Thực tế, **Internet là mạng lưới khổng lồ gồm hàng triệu sợi cáp quang** (kể cả dưới đáy đại dương) nối các `Router` và máy chủ vật lý với nhau.',
      visibleNodes: ['client', 'server'],
      highlight: ['client', 'server'],
      packets: [{ from: 'client', to: 'server', type: 'request', label: 'Đi đường nào?' }],
      metrics: { 'Khoảng cách': '~2.200 km (HN → SG)', 'Kết nối trực tiếp': 'Không có dây riêng' },
    },
    {
      title: 'Mô hình Client và Server',
      shortTitle: 'Client–Server',
      phase: 'setup',
      body: 'Mọi giao tiếp web bắt đầu từ hai vai: `Client` (trình duyệt hoặc app trên máy bạn — chủ động gửi yêu cầu) và `Server` (máy tính luôn bật 24/7 trong trung tâm dữ liệu — chờ yêu cầu và trả kết quả).',
      visibleNodes: ['client', 'server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Request: Cho xem ảnh' },
        { from: 'server', to: 'client', type: 'response', label: 'Response: Dữ liệu ảnh' },
      ],
      metrics: { 'Client': 'Chủ động hỏi', 'Server': 'Lắng nghe 24/7' },
    },
    {
      title: 'Vì sao không thể giữ 1 dây riêng cho mỗi người?',
      shortTitle: 'Vấn đề đường dây',
      phase: 'problem',
      body: 'Điện thoại bàn thời xưa dùng **chuyển mạch kênh (circuit switching)**: 2 người gọi nhau chiếm trọn 1 đường dây, dù đang im lặng không ai khác chen vào được. Với hàng tỷ thiết bị Internet, cách này hoàn toàn bất khả thi.',
      visibleNodes: ['client', 'home', 'isp', 'server'],
      highlight: ['isp'],
      packets: [{ from: 'client', to: 'home', type: 'error', label: 'Chiếm trọn đường dây!' }],
      metrics: { 'Kiểu cũ': 'Circuit switching', 'Hiệu suất': 'Lãng phí băng thông' },
    },
    {
      title: 'Giải pháp thiên tài: Chuyển mạch gói (Packet Switching)',
      shortTitle: 'Chia gói tin',
      phase: 'solution',
      body: 'Thay vì gửi nguyên tấm ảnh 2 MB một cục, máy bạn **cắt nó thành hàng nghìn `Packet` nhỏ** (mỗi gói tối đa ~1.500 byte). Mỗi gói mang theo địa chỉ đích và số thứ tự (`#1`, `#2`, `#3`...) để dùng chung đường dây với hàng triệu người khác.',
      visibleNodes: ['client', 'home', 'isp', 'cable', 'server'],
      packets: [
        { from: 'client', to: 'home', type: 'request', label: 'Gói #1' },
        { from: 'home', to: 'isp', type: 'request', label: 'Gói #1' },
        { from: 'isp', to: 'cable', type: 'request', label: 'Gói #1' },
        { from: 'cable', to: 'server', type: 'request', label: 'Gói #1' },
      ],
      metrics: { 'Kích thước MTU': '~1.500 bytes', 'Chia sẻ dây': 'Hàng triệu người cùng lúc' },
      callouts: [
        {
          kind: 'key',
          text: 'Mỗi gói tin độc lập nhau. Nếu 1 tuyến cáp bị đứt hoặc nghẽn, `Router` tự động lái gói tin sang tuyến dự phòng khác!',
        },
      ],
    },
    {
      title: 'Tự định tuyến qua nhiều chặng (Hop)',
      shortTitle: 'Đa chặng',
      phase: 'solution',
      body: 'Gói tin đi từ máy bạn → `Router` nhà → `ISP` (Viettel/VNPT/FPT) → tuyến cáp quang biển → Datacenter của `Server`. Mỗi lần nhảy qua 1 router gọi là 1 **hop** (thường mất 8–18 hop để đi quốc tế).',
      visibleNodes: ['client', 'home', 'isp', 'cable', 'server'],
      highlight: ['isp', 'cable'],
      packets: [
        { from: 'isp', to: 'cable', type: 'lost', label: 'Tuyến APG bị nghẽn' },
        { from: 'isp', to: 'server', type: 'request', label: 'Chuyển sang tuyến dự phòng' },
      ],
      metrics: { 'Số hop điển hình': '8 – 18 hops', 'RTT HN ↔ SG': '~35–50 ms' },
    },
    {
      title: 'Đóng gói theo 4 lớp (Mô hình TCP/IP)',
      shortTitle: '4 lớp TCP/IP',
      phase: 'solution',
      body: 'Giống như gửi thư bưu điện bỏ vào nhiều lớp phong bì: **Application** (nội dung HTTP) → bọc trong **Transport** (số thứ tự TCP, `Port`) → bọc trong **Internet** (địa chỉ IP) → bọc trong **Link** (sóng Wi-Fi/cáp quang).',
      visibleNodes: ['client', 'home', 'server'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'home', type: 'event', label: '[Link [IP [TCP [HTTP]]]]' },
        { from: 'home', to: 'server', type: 'response', label: 'Bóc từng lớp ở đích' },
      ],
      metrics: { 'Mô hình thực tế': 'TCP/IP 4 lớp', 'Mô hình lý thuyết': 'OSI 7 lớp' },
    },
    {
      title: 'Server ráp lại gói tin và gửi phản hồi',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Khi tất cả gói tin tới đích, máy chủ bóc các lớp phong bì, sắp xếp lại theo số thứ tự để khôi phục thông điệp gốc, xử lý rồi cắt phản hồi thành gói tin gửi ngược lại cho bạn.',
      visibleNodes: ['client', 'home', 'isp', 'cable', 'server'],
      packets: [
        { from: 'server', to: 'cable', type: 'response', label: 'Response #1..N' },
        { from: 'cable', to: 'isp', type: 'response', label: 'Response #1..N' },
        { from: 'isp', to: 'home', type: 'response', label: 'Response #1..N' },
        { from: 'home', to: 'client', type: 'response', label: 'Hiển thị trang!' },
      ],
      metrics: { 'Trạng thái': 'Hoàn tất 1 vòng RTT' },
    },
  ],
  theory: {
    intro:
      'Để hiểu mọi công nghệ web về sau (HTTP, WebSocket, CDN, Load Balancer), bạn cần nắm chắc bản chất vật lý và kiến trúc phân lớp của Internet. Đừng lo nếu bạn thấy nhiều thuật ngữ mới — hãy đọc ví dụ "gửi bưu phẩm chuyển nhà" dưới đây trước, mọi thứ sẽ sáng tỏ ngay lập tức.',
    beginnerAnalogy: {
      headline: 'Internet hoạt động y hệt hệ thống chuyển phát nhanh chia thùng đánh số!',
      story:
        'Giả sử bạn ở Hà Nội muốn gửi một bộ bàn ghế gỗ cồng kềnh vào cho bạn ở Singapore.\n- Nếu bạn thuê nguyên 1 xe tải siêu trường chặn kín cả cao tốc cho riêng mình (giống kiểu điện thoại bàn thời xưa), sẽ cực kỳ lãng phí và tắc đường toàn quốc.\n- Thay vào đó, công ty chuyển phát **tháo rời bộ bàn ghế ra thành 50 thùng nhỏ đánh số `1/50`, `2/50`...** (`Packet`). Trên mỗi thùng đều dán nhãn **địa chỉ người nhận + người gửi**.\n- Các thùng này đi chung xe với hàng của hàng triệu người khác qua nhiều **trạm trung chuyển** (`Router`). Nếu Quốc lộ 1 bị tắc, trạm trung chuyển tự động lái các thùng tiếp theo sang đường cao tốc khác! Tới Singapore, bạn của bạn dựa vào số `1/50 → 50/50` để lắp lại thành bộ bàn ghế nguyên vẹn!',
      mapping: [
        {
          realLife: 'Người đặt hàng & Cửa hàng bán đồ',
          techConcept: '`Client` & `Server`',
          meaning: 'Điện thoại/trình duyệt của bạn là Client (chủ động yêu cầu); máy tính của Shopee/Google là Server (phục vụ 24/7).',
        },
        {
          realLife: '50 thùng carton nhỏ có đánh số 1/50..50/50',
          techConcept: '`Packet` (Gói tin)',
          meaning: 'Tấm ảnh hay trang web được cắt nhỏ (~1.500 byte/gói) để đi xen kẽ chung đường cáp quang với mọi người.',
        },
        {
          realLife: 'Các trạm bưu cục trung chuyển trên đường đi',
          techConcept: '`Router` (Bộ định tuyến)',
          meaning: 'Thiết bị đọc địa chỉ đích trên từng gói tin rồi quyết định đẩy nó sang nhánh cáp tiếp theo nào nhanh nhất.',
        },
        {
          realLife: 'Bỏ thư vào phong bì → bỏ vào thùng carton → chất lên máy bay',
          techConcept: 'Đóng gói 4 lớp TCP/IP',
          meaning: 'Nội dung web (HTTP) bọc trong lớp đảm bảo đủ số thùng (TCP), bọc trong địa chỉ nhà (IP), rồi truyền bằng sóng Wi-Fi/cáp quang (Link).',
        },
      ],
    },
    sections: [
      {
        heading: 'Giải thích chậm từng bước: Tại sao "băng thông cao" vẫn có thể thấy web chậm?',
        paragraphs: [
          'Người mới thường nhầm lẫn hai khái niệm hoàn toàn khác nhau: **Băng thông (Bandwidth)** và **Độ trễ (`RTT`)**. Hãy tưởng tượng một con đường cao tốc nối Hà Nội và Singapore:',
          '- **Băng thông (ví dụ 300 Mbps)** là **số làn xe** của đường cao tốc — đường 10 làn chở được rất nhiều hàng cùng lúc (tải phim 4 GB nhanh).\n- **Độ trễ (`RTT`, ví dụ 40 ms)** là **thời gian 1 chiếc xe máy chạy hết chiều dài con đường rồi quay về** — dù đường rộng 100 làn thì xe máy vẫn không thể chạy nhanh hơn giới hạn tốc độ ánh sáng trong sợi cáp quang!',
          'Khi bạn bấm mở một trang web, trình duyệt phải hỏi-đáp nhiều lượt ngắn liên tiếp (hỏi IP, bắt tay kết nối, xin mã hóa, xin HTML). Vì vậy **độ trễ thấp (`RTT` nhỏ) quyết định cảm giác "mở web tức thì"** còn nhiều hơn cả gói cước băng thông lớn.',
        ],
      },
      {
        heading: 'Chuyển mạch gói (Packet Switching) hoạt động thế nào?',
        paragraphs: [
          'Dữ liệu trước khi lên mạng được cắt thành các khối nhỏ gọi là `Packet` (thường tối đa 1.500 byte — gọi là MTU trên Ethernet). Mỗi gói gồm hai phần: **Header** (nhãn ghi địa chỉ nguồn, đích, số thứ tự) và **Payload** (mẩu dữ liệu thật).',
          'Nhờ đó, nhiều người dùng có thể xen kẽ gói tin của mình trên cùng một sợi cáp quang mà không phải chờ nhau. Các gói tin thậm chí có thể đi theo những tuyến đường khác nhau rồi ráp lại ở đích.',
        ],
      },
      {
        heading: 'Đối chiếu mô hình TCP/IP (4 lớp) và OSI (7 lớp)',
        paragraphs: [
          'Trong trường học bạn thường nghe mô hình OSI 7 lớp, còn ngoài thực tế Internet chạy theo mô hình TCP/IP 4 lớp. Mỗi lớp chỉ cần lo đúng việc của mình và tin tưởng lớp bên dưới:',
        ],
        table: {
          headers: ['Lớp TCP/IP', 'Tương ứng OSI', 'Nhiệm vụ chính', 'Ví dụ giao thức'],
          rows: [
            ['4. Application', 'Application, Presentation, Session', 'Giao tiếp giữa ứng dụng (web, email, chat)', 'HTTP, HTTPS, DNS, SMTP, WebSocket'],
            ['3. Transport', 'Transport', 'Chọn đúng ứng dụng (`Port`), đảm bảo đủ/đúng thứ tự', '`TCP`, `UDP`'],
            ['2. Internet', 'Network', 'Định địa chỉ toàn cầu và dẫn đường qua nhiều mạng', 'IPv4, IPv6, ICMP (ping)'],
            ['1. Link', 'Data Link, Physical', 'Truyền bit 0/1 qua sóng Wi-Fi, dây mạng, cáp quang', 'Ethernet, Wi-Fi (802.11)'],
          ],
        },
      },
      {
        heading: 'Cấu trúc đóng gói (Encapsulation) nhìn bằng sơ đồ byte thật',
        paragraphs: [
          'Tại sao Internet phải chia thành 4 lớp tách biệt thay vì gộp chung 1 giao thức duy nhất? Theo tư duy gốc (**First Principles**), sự tách lớp giúp **một lớp thay đổi mà không phá vỡ các lớp khác**: bạn có thể đổi Wi-Fi sang 5G hay cáp quang (Lớp 1) mà trình duyệt Chrome (Lớp 4) không phải viết lại dù chỉ 1 dòng code.',
        ],
        code: {
          language: 'text',
          caption: 'Sơ đồ đóng gói một gói tin HTTP đi qua Ethernet/Wi-Fi (MTU tối đa 1.500 bytes)',
          content: `+--------------+-----------+------------+----------------------------+-----+
| Ethernet Hdr | IP Header | TCP Header |   HTTP Payload (dữ liệu)   | FCS |
|   14 bytes   | 20 bytes  |  20 bytes  |    tối đa ~1.460 bytes     | 4 B |
+--------------+-----------+------------+----------------------------+-----+
  ^ Lớp 1 Link   ^ Lớp 2 IP  ^ Lớp 3 TCP         ^ Lớp 4 Application`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Phân mảnh gói tin (IP Fragmentation) & Path MTU Blackhole',
        scenario: 'Server gửi gói tin 1.500 bytes nhưng một chặng VPN/PPPoE giữa đường chỉ cho phép MTU 1.492 hoặc 1.400 bytes, đồng thời tường lửa chặn gói báo lỗi ICMP "Fragmentation Needed".',
        impact: 'Kết nối TCP bắt tay thành công (gói SYN nhỏ), nhưng hễ tải trang hoặc gửi dữ liệu lớn là kết nối **treo cứng không hồi đáp**.',
        mitigation: 'Hiểu khái niệm MTU/MSS clamping; khi gặp lỗi "ping được, mở kết nối được nhưng tải file bị treo", kiểm tra ngay MTU trên đường truyền VPN/PPPoE.',
      },
      {
        title: 'Bất đối xứng định tuyến (Asymmetric Routing) & Mất gói từng đợt',
        scenario: 'Chiều đi từ Hà Nội sang Singapore đi qua tuyến cáp A (35 ms), nhưng chiều về bị nhà mạng lái qua Hồng Kông (95 ms) hoặc tuyến đang nghẽn 5% packet loss.',
        impact: 'Dù băng thông gói cước 300 Mbps, người dùng vẫn thấy web giật cục vì TCP phải liên tục giảm tốc độ (congestion control) khi thấy mất gói.',
        mitigation: 'Dùng `mtr` / `tracert` đo cả mất gói từng chặng thay vì chỉ nhìn tốc độ Speedtest.',
      },
      {
        title: 'Gói tin đến sai thứ tự (Out-of-order Delivery) khi có nhiều tuyến song song',
        scenario: 'Gói #1 đi tuyến chậm, gói #2 đi tuyến nhanh hơn và tới máy chủ trước gói #1.',
        impact: 'Nếu ứng dụng tự chạy trên giao thức không sắp xếp (như UDP thô), dữ liệu ghép lại bị đảo lộn hoàn toàn.',
        mitigation: 'Dùng `TCP` (tự sắp xếp theo Sequence Number) hoặc tự gắn số thứ tự/timestamp ở tầng ứng dụng khi dùng `UDP`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khi khách báo "web chậm quá"',
        junior: 'Đo Speedtest thấy 200 Mbps rồi kết luận "mạng nhanh lắm, chắc do máy khách yếu".',
        senior: 'Phân biệt ngay **Băng thông (Bandwidth)** và **Độ trễ (`RTT`) + Mất gói (Packet loss)**. Một đường 200 Mbps nhưng `RTT` 250 ms + mất 3% gói sẽ duyệt web chậm hơn nhiều so với đường 20 Mbps có `RTT` 10 ms.',
      },
      {
        topic: 'Chẩn đoán mất mạng',
        junior: 'Thấy 4 vạch Wi-Fi và không mở được Google → reset trình duyệt hoặc cài lại máy.',
        senior: 'Kiểm tra từng lớp từ dưới lên: `ipconfig` (Lớp 1–2) → `ping <gateway>` (LAN) → `ping 8.8.8.8` (Internet/ISP) → `nslookup google.com` (Lớp 4 DNS). Khoanh vùng lỗi trong 30 giây.',
      },
      {
        topic: 'Thiết kế hệ thống phục vụ khách Việt Nam',
        junior: 'Thuê server rẻ ở Mỹ cho tiết kiệm chi phí.',
        senior: 'Tính chi phí vật lý tốc độ ánh sáng: Hà Nội ↔ Mỹ tối thiểu ~180–220 ms/RTT (gấp 6 lần Singapore/Việt Nam), ảnh hưởng trực tiếp tỷ lệ chuyển đổi và rủi ro đứt cáp quang biển.',
      },
    ],
    myths: [
      {
        myth: 'Wi-Fi chính là Internet.',
        truth:
          'Wi-Fi chỉ là lớp 1 (Link) nối laptop/điện thoại của bạn tới cục `Router` trong phòng (khoảng vài mét). Bạn hoàn toàn có thể có 4 vạch Wi-Fi đầy nhưng vẫn mất Internet nếu dây cáp quang từ router ra nhà mạng (`ISP`) bị đứt!',
      },
      {
        myth: 'Dữ liệu Internet truyền qua vệ tinh là chủ yếu.',
        truth:
          'Hơn 98% lưu lượng Internet quốc tế đi qua **cáp quang biển** đặt dưới đáy đại dương (như tuyến AAG, APG, AAE-1 nối Việt Nam ra Singapore, Hồng Kông, Mỹ), không phải vệ tinh.',
      },
    ],
    references: [
      { label: 'RFC 1122 — Requirements for Internet Hosts', url: 'https://datatracker.ietf.org/doc/html/rfc1122' },
      { label: 'MDN — How the Internet works', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_the_Internet_works' },
    ],
  },
  realWorld: [
    {
      app: 'Cáp quang biển Việt Nam (APG / AAG)',
      tag: 'Hạ tầng thật',
      title: 'Vì sao đứt cáp quang biển thì YouTube/Discord chậm, còn VNExpress vẫn nhanh?',
      story:
        'Máy chủ của VNExpress, Shopee VN hay ngân hàng nội địa đặt ngay tại Việt Nam (hoặc có máy chủ biên ngay trong nước), nên gói tin chỉ đi loanh quanh qua các `Router` nội địa (`RTT` ~5–15 ms). Ngược lại, dịch vụ đặt máy chủ ở Mỹ/châu Âu bắt buộc phải đi qua các tuyến cáp quang biển; khi một tuyến đứt, lưu lượng dồn sang tuyến còn lại gây nghẽn và mất gói.',
      takeaway: 'Khoảng cách vật lý và tuyến cáp định tuyến quyết định trực tiếp độ trễ bạn cảm nhận.',
    },
    {
      app: 'Mạng gia đình',
      tag: 'Chẩn đoán lỗi',
      title: '4 vạch Wi-Fi nhưng không vào được web — kiểm tra lớp nào trước?',
      story:
        '4 vạch Wi-Fi chỉ chứng tỏ Lớp 1 (Link từ điện thoại tới router) ổn. Kỹ sư sẽ thử `ping 192.168.1.1` (tới router nhà) → ổn; rồi `ping 8.8.8.8` (ra Internet) → nếu rớt tức là mất kết nối từ router tới `ISP`; nếu `8.8.8.8` chạy mà gõ `google.com` không vào thì lỗi nằm ở `DNS`!',
      takeaway: 'Hiểu 4 lớp TCP/IP giúp bạn kiểm tra lỗi mạng có phương pháp, từ dưới lên trên.',
    },
  ],
  lab: {
    summary: 'Dùng `ping` và `tracert` ngay trên Windows PowerShell để nhìn thấy từng router (hop) mà gói tin của bạn đi qua.',
    tools: ['PowerShell', 'ping', 'tracert'],
    steps: [
      {
        title: 'Đo độ trễ (RTT) tới máy chủ Google DNS',
        instruction: 'Chạy lệnh `ping` gửi 4 gói tin ICMP tới `8.8.8.8` và đọc cột `time=...ms`.',
        command: 'ping 8.8.8.8',
        expectedOutput: 'Reply from 8.8.8.8: bytes=32 time=25ms TTL=116\nPackets: Sent = 4, Received = 4, Lost = 0 (0% loss)',
      },
      {
        title: 'Lần theo từng Router tới google.com',
        instruction: 'Chạy `tracert` để xem danh sách tất cả các router (hop) trên đường đi. Dòng 1 luôn là router Wi-Fi nhà bạn!',
        command: 'tracert -d -h 15 google.com',
        expectedOutput: '1    2 ms    1 ms    1 ms  192.168.1.1\n2    5 ms    4 ms    5 ms  <IP của ISP>\n...\n10  32 ms   31 ms   32 ms  142.250.x.x',
        tip: 'Cờ `-d` tắt tra cứu tên ngược để lệnh chạy nhanh hơn nhiều. Một số router chặn ICMP sẽ hiện `* * *` — điều đó hoàn toàn bình thường.',
      },
      {
        title: 'So sánh RTT nội địa vs quốc tế',
        instruction: 'Chạy ping tới `vnexpress.net` rồi so sánh số ms với `github.com`.',
        command: 'ping -n 3 vnexpress.net; ping -n 3 github.com',
      },
    ],
    reflectionQuestions: [
      'Ở lệnh `tracert`, hop số 1 có địa chỉ IP gì? Nó là thiết bị nào trong nhà bạn?',
      'Vì sao độ trễ tới `vnexpress.net` thường nhỏ hơn nhiều so với `github.com`?',
    ],
  },
  quiz: [
    {
      id: 'm1-01-q1',
      kind: 'single',
      prompt: 'Ưu điểm cốt lõi của chuyển mạch gói (`Packet` switching) so với chuyển mạch kênh cổ điển là gì?',
      options: [
        'Không cần địa chỉ IP',
        'Nhiều người dùng có thể chia sẻ chung đường truyền và gói tin tự đổi tuyến khi 1 nhánh bị sự cố',
        'Gói tin luôn đi tới đích trong đúng 0 ms',
        'Không bao giờ xảy ra mất gói',
      ],
      correctIndex: 1,
      explanation: 'Chia nhỏ thành từng gói độc lập giúp chia sẻ tối đa băng thông và tăng khả năng chịu lỗi khi một tuyến cáp gặp sự cố.',
    },
    {
      id: 'm1-01-q2',
      kind: 'single',
      prompt: 'Trong mô hình TCP/IP 4 lớp, giao thức HTTP và DNS nằm ở lớp nào?',
      options: ['Link', 'Internet', 'Transport', 'Application'],
      correctIndex: 3,
      explanation: 'HTTP, HTTPS, DNS, SMTP đều là giao thức tầng Ứng dụng (Application).',
    },
    {
      id: 'm1-01-q3',
      kind: 'incident',
      context: 'Laptop báo Wi-Fi đầy 4 vạch. Bạn chạy `ping 192.168.1.1` (router nhà) thì nhận phản hồi 2 ms, nhưng chạy `ping 8.8.8.8` thì báo "Request timed out".',
      prompt: 'Đoạn nào đang gặp sự cố?',
      options: [
        'Card Wi-Fi của laptop bị hỏng',
        'Đường truyền từ Router nhà ra ISP/Internet đang bị gián đoạn',
        'Trình duyệt Chrome bị lỗi',
        'Trang google.com bị sập',
      ],
      correctIndex: 1,
      explanation: 'Ping được router nhà nghĩa là kết nối Wi-Fi nội bộ ổn; nhưng không ra được `8.8.8.8` cho thấy đứt gãy nằm giữa router nhà và nhà mạng ISP.',
    },
    {
      id: 'm1-01-q4',
      kind: 'single',
      prompt: 'Lệnh `tracert` trên Windows giúp bạn quan sát điều gì?',
      options: [
        'Mật khẩu Wi-Fi đã lưu',
        'Danh sách các Router (hop) mà gói tin đi qua và thời gian ở mỗi chặng',
        'Danh sách các file đang mở trong VS Code',
        'Tốc độ CPU của máy chủ đích',
      ],
      correctIndex: 1,
      explanation: '`tracert` (traceroute) lần lượt tăng giới hạn TTL của gói tin để lộ ra địa chỉ IP và độ trễ của từng router trung gian.',
    },
    {
      id: 'm1-01-q5',
      kind: 'single',
      prompt: 'Hơn 98% lưu lượng Internet liên lục địa thực tế đi qua đâu?',
      options: ['Vệ tinh quỹ đạo thấp', 'Hệ thống cáp quang biển dưới đáy đại dương', 'Sóng radio AM/FM', 'Tháp phát sóng 5G'],
      correctIndex: 1,
      explanation: 'Cáp quang biển có băng thông cực lớn và độ trễ thấp hơn nhiều so với truyền qua vệ tinh.',
    },
  ],
  interview: [
    {
      question: 'Giải thích ngắn gọn khái niệm Encapsulation (đóng gói) trong mạng máy tính.',
      answer:
        'Khi dữ liệu đi từ lớp Application xuống lớp Link ở phía gửi, mỗi lớp bọc thêm một phần tiêu đề (header) chứa thông tin điều khiển của riêng lớp đó (HTTP → TCP header → IP header → Ethernet frame). Ở phía nhận, quá trình diễn ra ngược lại (decapsulation).',
    },
  ],
  deliverable: {
    title: 'Lập quy trình khoanh vùng sự cố mạng 4 lớp (Runbook cho đội Hỗ trợ)',
    brief: `Bối cảnh: Khách hàng tại chi nhánh TP.HCM báo "Wi-Fi căng đét 4 vạch nhưng mở trang thanh toán https://pay.shop.vn không tải được, xoay mãi rồi báo lỗi".
Yêu cầu: Viết một quy trình kiểm tra gồm đúng 4 bước theo thứ tự từ Lớp 1 lên Lớp 4 của mô hình TCP/IP. Mỗi bước ghi rõ:
1) Câu lệnh Windows cần chạy
2) Nếu bước đó THẤT BẠI thì kết luận lỗi ở đâu
3) Nếu bước đó THÀNH CÔNG thì chuyển sang bước tiếp theo nào.`,
    rubric: [
      '30% Đúng thứ tự phân lớp TCP/IP từ dưới lên trên (Link → LAN → Internet → DNS/App)',
      '25% Câu lệnh chạy thật được trên Windows (ipconfig, ping, tracert, nslookup, curl.exe)',
      '20% Giải thích rõ TẠI SAO bước trước thành công mới loại trừ được nguyên nhân đó',
      '15% Có xét tới ngoại lệ (ví dụ router chặn ICMP/ping nhưng web vẫn chạy, hoặc tường lửa chặn cổng 443)',
      '10% Trình bày mạch lạc, ngắn gọn để người trực sự cố làm theo được ngay',
    ],
    sampleSolution: `Bước 1 (Lớp 1–2 · Kiểm tra LAN & IP nội bộ): Chạy \`ipconfig\`.
- Thất bại (không có IPv4 hoặc ra 169.254.x.x): Lỗi DHCP hoặc kết nối Wi-Fi/cáp mạng tới Router.
- Thành công (có IP như 192.168.1.x & Gateway 192.168.1.1) → sang Bước 2.

Bước 2 (Lớp 2 · Kiểm tra chặng tới Router nhà): Chạy \`ping 192.168.1.1\`.
- Thất bại: Sóng Wi-Fi nhiễu, router treo hoặc chặn nội bộ.
- Thành công (time < 5ms) → sang Bước 3.

Bước 3 (Lớp 2–3 · Kiểm tra ra Internet/ISP): Chạy \`ping 8.8.8.8\` và \`tracert -d 8.8.8.8\`.
- Thất bại: Đứt cáp từ Router ra ISP hoặc mất kết nối quốc tế (nếu chặng 2 là IP ISP đã rớt).
- Thành công → sang Bước 4.

Bước 4 (Lớp 4 · Kiểm tra DNS & HTTPS): Chạy \`nslookup pay.shop.vn\` rồi \`curl.exe -I https://pay.shop.vn\`.
- \`nslookup\` lỗi: Sự cố DNS (thử đổi sang 1.1.1.1).
- \`nslookup\` ra IP nhưng \`curl.exe\` timeout: Server pay.shop.vn sập, tường lửa chặn cổng 443, hoặc lỗi Path MTU.
*Lưu ý ngoại lệ:* Một số mạng doanh nghiệp chặn gói ICMP nên \`ping\` fail không có nghĩa Internet chết — luôn xác nhận chéo bằng \`curl.exe\`.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao gói tin Ethernet chuẩn bị giới hạn ở 1.500 bytes (MTU) mà không làm to luôn 1 MB để đỡ tốn công cắt ghép?',
      expectedPoints: 'Nếu gói 1 MB bị lỗi chỉ 1 bit trên đường truyền, ta phải gửi lại cả 1 MB (lãng phí lớn). Hơn nữa một gói quá lớn sẽ chiếm dụng đường truyền làm các gói nhỏ của người khác (như gọi thoại/game) phải chờ rất lâu, tăng độ trễ (serialization delay).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tuyến cáp quang biển APG vừa đứt khiến mất gói đi Mỹ lên 8%. Khách hàng Việt Nam vào web của ta bị treo liên tục dù băng thông server vẫn dư 90%. Bạn xử lý ngắn hạn và dài hạn thế nào?',
      expectedPoints: 'Ngắn hạn: bật CDN có PoP tại Việt Nam/Singapore để giữ lưu lượng ở gần, tránh đi qua tuyến cáp đứt. Dài hạn: đặt máy chủ/edge tại Việt Nam hoặc Singapore (multi-region) và cấu hình định tuyến dự phòng nhiều nhà cung cấp.',
    },
    {
      role: 'Security Lead',
      question: 'Gói tin đi qua 12 Router trung gian của nhiều nhà mạng khác nhau — vậy ai đang nhìn thấy nội dung bên trong gói tin của khách hàng?',
      expectedPoints: 'Mọi Router trung gian ĐỀU đọc được IP nguồn/đích (Lớp 2) và Port (Lớp 3) để dẫn đường. Nếu Lớp 4 dùng HTTP thường (không mã hóa), mọi Router đều đọc trộm và sửa được toàn bộ dữ liệu! Do đó bắt buộc dùng HTTPS (TLS) để mã hóa phần Payload.',
    },
  ],
};

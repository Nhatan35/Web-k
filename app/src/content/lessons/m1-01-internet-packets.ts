import type { Lesson } from '../../types';

export const m1_01_internet_packets: Lesson = {
  slug: 'm1-01-internet-packets',
  module: 1,
  order: 1,
  code: '1.1',
  title: 'Internet là gì? Client, Server và gói tin',
  subtitle: 'Hiểu tận gốc Internet là "mạng của các mạng", cơ chế chuyển mạch gói (Packet Switching), RTT vs Bandwidth và mô hình 4 lớp TCP/IP.',
  minutes: 18,
  level: 'beginner',
  simulator: 'packet-journey',
  practicalGoal: {
    goal: 'Giúp bạn nhìn xuyên qua chữ "đám mây" để thấy bản chất vật lý của Internet, phân biệt chính xác Băng thông (Bandwidth) với Độ trễ (RTT), và biết cách khoanh vùng sự cố mất mạng theo 4 lớp TCP/IP ngay trên máy Windows.',
    applications: [
      {
        situation: 'Wi-Fi hiện đủ 4 vạch nhưng không mở được Shopee hay Google',
        howYouUseIt: 'Kiểm tra từng lớp từ dưới lên bằng `ipconfig`, `ping 192.168.1.1`, `ping 8.8.8.8` và `nslookup` để biết chính xác lỗi do Wi-Fi nhà, nhà mạng ISP hay DNS trong 30 giây.',
      },
      {
        situation: 'Khách hàng phản ánh web chậm dù gói cước Internet nhà họ tới 300 Mbps',
        howYouUseIt: 'Dùng `ping` và `tracert` để đo `RTT` và tỷ lệ mất gói ở từng chặng, chứng minh nút thắt nằm ở khoảng cách địa lý hoặc nghẽn tuyến cáp quang biển thay vì băng thông.',
      },
      {
        situation: 'Tư vấn chọn vị trí đặt máy chủ (Region) cho dự án phục vụ người dùng Việt Nam',
        howYouUseIt: 'Tính được chi phí độ trễ vật lý: máy chủ ở Việt Nam (~10 ms) hoặc Singapore (~35 ms) nhanh gấp 5–6 lần máy chủ đặt ở Mỹ (~200 ms) ở mỗi vòng hỏi đáp.',
      },
    ],
    usedBy: ['Người mới bắt đầu', 'Frontend / Backend', 'QA / Tester', 'DevOps / SRE'],
  },
  outcomes: [
    'Phân biệt rõ vai trò `Client`, `Server`, `Router`, `ISP` và mô hình ngang hàng (Peer-to-Peer)',
    'Giải thích từ nguyên lý gốc vì sao dữ liệu phải cắt thành `Packet` (~1.500 bytes) thay vì chiếm trọn 1 đường dây',
    'Phân biệt chính xác Băng thông (Bandwidth) với Độ trễ (`RTT`) và đọc được kết quả lệnh `ping`, `tracert`',
    'Nắm vững 4 lớp của mô hình TCP/IP (Application, Transport, Internet, Link) và cơ chế đóng gói (Encapsulation)',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Máy của bạn', sublabel: 'Client (Hà Nội)', x: 120, y: 230 },
    { id: 'home', kind: 'router', label: 'Router nhà', sublabel: 'Wi-Fi / LAN', x: 320, y: 230 },
    { id: 'isp', kind: 'isp', label: 'ISP Việt Nam', sublabel: 'Viettel / VNPT / FPT', x: 530, y: 140 },
    { id: 'cable', kind: 'router', label: 'Router Quốc tế', sublabel: 'Cáp quang biển APG', x: 720, y: 310 },
    { id: 'server', kind: 'server', label: 'Web Server', sublabel: 'Singapore / Mỹ', x: 880, y: 230 },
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
      title: 'Bước 1: Internet không phải "đám mây" vô hình lơ lửng trên trời',
      shortTitle: 'Ảo tưởng mây',
      phase: 'problem',
      body: 'Nhiều người mới nghe cụm từ "lên đám mây" nên tưởng ảnh hay tin nhắn tự bay thẳng qua không trung tới máy chủ. Thực tế, **Internet là một mạng lưới vật lý khổng lồ** gồm hàng triệu sợi cáp quang (hơn 98% lưu lượng quốc tế đi dưới đáy đại dương) nối các bộ định tuyến (`Router`) và máy chủ đặt trong các tòa nhà trung tâm dữ liệu.',
      visibleNodes: ['client', 'server'],
      highlight: ['client', 'server'],
      packets: [{ from: 'client', to: 'server', type: 'request', label: 'Đi bằng đường nào?' }],
      metrics: { 'Khoảng cách HN → SG': '~2.200 km', 'Kết nối trực tiếp': 'Không có dây riêng' },
      callouts: [
        {
          kind: 'myth',
          title: 'Hiểu nhầm phổ biến',
          text: 'Dữ liệu Internet không truyền chủ yếu qua vệ tinh! Cáp quang biển dưới đáy đại dương mới là "xương sống" chịu hơn 98% lưu lượng toàn cầu.',
        },
      ],
    },
    {
      title: 'Bước 2: Hai vai trò nền tảng — Client (khách) và Server (chủ)',
      shortTitle: 'Client–Server',
      phase: 'setup',
      body: 'Mọi tương tác web bắt đầu từ hai vai rõ ràng. `Client` là trình duyệt Chrome hoặc app trên điện thoại của bạn — luôn là bên **chủ động gửi yêu cầu** (Request). Còn `Server` là máy tính chuyên dụng bật 24/7 trong Datacenter — luôn **lắng nghe và trả về kết quả** (Response) cho hàng triệu Client cùng lúc.',
      visibleNodes: ['client', 'server'],
      highlight: ['client', 'server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Request: Cho xem ảnh' },
        { from: 'server', to: 'client', type: 'response', label: 'Response: Dữ liệu ảnh' },
      ],
      metrics: { 'Client': 'Chủ động hỏi', 'Server': 'Lắng nghe 24/7' },
    },
    {
      title: 'Bước 3: Vì sao không thể kéo 1 đường dây riêng cho mỗi cuộc nói chuyện?',
      shortTitle: 'Độc chiếm dây',
      phase: 'problem',
      body: 'Điện thoại bàn thời xưa dùng **chuyển mạch kênh (Circuit Switching)**: khi bạn gọi cho người thân, tổng đài khóa cứng một mạch dây dành riêng cho 2 người. Ngay cả khi hai bạn im lặng 10 giây, không ai khác chen vào dùng dây đó được. Với hàng chục tỷ thiết bị Internet ngày nay, cách độc chiếm dây này hoàn toàn bất khả thi và cực kỳ lãng phí.',
      visibleNodes: ['client', 'home', 'isp', 'server'],
      highlight: ['isp'],
      packets: [{ from: 'client', to: 'home', type: 'error', label: 'Khóa cứng đường dây!' }],
      metrics: { 'Kiểu cũ': 'Circuit Switching', 'Nhược điểm': 'Tắc nghẽn & lãng phí' },
    },
    {
      title: 'Bước 4: Ý tưởng thiên tài — Chuyển mạch gói (Packet Switching)',
      shortTitle: 'Chia gói tin',
      phase: 'solution',
      body: 'Thay vì gửi nguyên tấm ảnh 2 MB thành một khối khổng lồ, máy bạn **cắt nhỏ nó thành hơn 1.400 `Packet`** (mỗi gói tối đa khoảng **1.500 bytes** — gọi là `MTU`). Mỗi gói giống một mảnh ghép độc lập: mang nhãn địa chỉ nguồn, địa chỉ đích và số thứ tự (`#1`, `#2`, `#3`...) để đi xen kẽ chung một sợi cáp quang với hàng triệu người dùng khác.',
      visibleNodes: ['client', 'home', 'isp', 'cable', 'server'],
      highlight: ['client', 'home'],
      packets: [
        { from: 'client', to: 'home', type: 'request', label: 'Gói #1 (1.500 B)' },
        { from: 'home', to: 'isp', type: 'request', label: 'Gói #1 xen kẽ' },
        { from: 'isp', to: 'cable', type: 'request', label: 'Gói #1 ra biển' },
        { from: 'cable', to: 'server', type: 'request', label: 'Gói #1 tới đích' },
      ],
      metrics: { 'MTU chuẩn': '1.500 bytes', 'Chia sẻ cáp': 'Hàng triệu người cùng lúc' },
      callouts: [
        {
          kind: 'key',
          text: 'Cắt nhỏ dữ liệu thành từng `Packet` mang lại 2 sức mạnh: chia sẻ tối đa sợi cáp quang và nếu 1 gói bị lỗi trên đường thì chỉ cần gửi lại đúng 1 gói nhỏ đó!',
        },
      ],
    },
    {
      title: 'Bước 5: Gói tin nhảy qua từng trạm trung chuyển (Hop)',
      shortTitle: 'Nhảy qua Hop',
      phase: 'solution',
      body: 'Gói tin không biết trước toàn bộ bản đồ Internet. Nó chỉ đi từng chặng một: Máy của bạn → `Router` Wi-Fi nhà → nhà mạng `ISP` (Viettel/VNPT/FPT) → Router quốc tế → Datacenter của `Server`. Mỗi lần gói tin đi qua 1 thiết bị định tuyến được gọi là 1 **hop**. Truy cập trang web quốc tế thường nhảy qua **8 đến 18 hops** chỉ trong vài chục mili-giây.',
      visibleNodes: ['client', 'home', 'isp', 'cable', 'server'],
      highlight: ['home', 'isp', 'cable'],
      packets: [
        { from: 'client', to: 'home', type: 'request', label: 'Hop 1 (1 ms)' },
        { from: 'home', to: 'isp', type: 'request', label: 'Hop 2 (5 ms)' },
        { from: 'isp', to: 'cable', type: 'request', label: 'Hop 6 (22 ms)' },
        { from: 'cable', to: 'server', type: 'request', label: 'Hop 10 (38 ms)' },
      ],
      metrics: { 'Số hop quốc tế': '8 – 18 hops', 'RTT HN ↔ SG': '~35–50 ms' },
    },
    {
      title: 'Bước 6: Đứt cáp hoặc nghẽn tuyến? Router tự lái sang đường dự phòng!',
      shortTitle: 'Tự đổi tuyến',
      phase: 'solution',
      body: 'Vì mỗi `Packet` đều tự mang địa chỉ đích độc lập, mạng Internet có khả năng tự phục hồi đáng kinh ngạc. Khi tuyến cáp quang biển APG bị đứt hoặc quá tải, các `Router` của nhà mạng lập tức cập nhật bảng định tuyến và **lái các gói tin tiếp theo sang tuyến dự phòng** (ví dụ qua đường bộ sang Hồng Kông hoặc tuyến cáp khác) mà người dùng không cần khởi động lại máy.',
      visibleNodes: ['client', 'home', 'isp', 'cable', 'server'],
      highlight: ['isp', 'cable'],
      packets: [
        { from: 'isp', to: 'cable', type: 'lost', label: 'Tuyến APG nghẽn!' },
        { from: 'isp', to: 'server', type: 'request', label: 'Lái sang tuyến dự phòng ✓' },
      ],
      metrics: { 'Khả năng chịu lỗi': 'Tự động đổi tuyến', 'Hậu quả khi nghẽn': 'Tăng RTT & mất gói' },
      callouts: [
        {
          kind: 'changed',
          text: 'Các gói tin của CÙNG một tấm ảnh hoàn toàn có thể đi theo 2 tuyến cáp khác nhau và tới đích sai thứ tự — tầng `TCP` sẽ lo việc sắp xếp lại!',
        },
      ],
    },
    {
      title: 'Bước 7: Phân công rõ ràng bằng mô hình 4 lớp TCP/IP',
      shortTitle: '4 lớp TCP/IP',
      phase: 'setup',
      body: 'Xây dựng cả mạng toàn cầu bằng một chương trình khổng lồ duy nhất sẽ cực kỳ rối rắm. Các kỹ sư chia công việc thành **4 lớp độc lập** xếp chồng lên nhau: **4. Application** (nội dung HTTP/DNS), **3. Transport** (đảm bảo đủ gói `TCP`/`UDP` & chọn `Port`), **2. Internet** (địa chỉ `IP` dẫn đường xuyên quốc gia), và **1. Link** (biến bit 0/1 thành sóng Wi-Fi hoặc tia sáng cáp quang).',
      visibleNodes: ['client', 'home', 'server'],
      highlight: ['client'],
      packets: [{ from: 'client', to: 'home', type: 'event', label: 'App → Transport → IP → Link' }],
      metrics: { 'Chuẩn thực tế': 'TCP/IP (4 lớp)', 'Chuẩn tham chiếu': 'OSI (7 lớp)' },
    },
    {
      title: 'Bước 8: Cơ chế đóng gói (Encapsulation) và bóc gói (Decapsulation)',
      shortTitle: 'Đóng & mở gói',
      phase: 'solution',
      body: 'Giống bỏ thư vào nhiều lớp phong bì: khi dữ liệu đi từ lớp 4 xuống lớp 1 ở máy gửi, mỗi lớp bọc thêm phần tiêu đề (`Header`) riêng của nó thành `[Ethernet [IP [TCP [HTTP]]]]`. Khi gói tin tới `Server`, máy chủ làm ngược lại (Decapsulation): bóc từng lớp vỏ từ ngoài vào trong, kiểm tra địa chỉ IP, sắp xếp đủ gói TCP rồi giao nội dung HTTP nguyên vẹn cho ứng dụng web.',
      visibleNodes: ['client', 'home', 'server'],
      highlight: ['client', 'server'],
      packets: [
        { from: 'client', to: 'home', type: 'request', label: 'Đóng gói: [Link[IP[TCP[HTTP]]]]' },
        { from: 'home', to: 'server', type: 'response', label: 'Bóc từng lớp ở Server' },
      ],
      metrics: { 'Overhead Header': '~54 bytes/gói', 'Payload tối đa': '~1.460 bytes' },
      callouts: [
        {
          kind: 'good',
          text: 'Nhờ tách lớp, bạn có thể đổi từ Wi-Fi sang 5G hay dây mạng LAN (Lớp 1) mà trình duyệt Chrome (Lớp 4) không phải sửa dù chỉ 1 dòng code!',
        },
      ],
    },
    {
      title: 'Bước 9: Hoàn tất 1 vòng RTT — sẵn sàng tự đo bằng PowerShell!',
      shortTitle: 'Tóm tắt 1.1',
      phase: 'recap',
      body: 'Khi máy chủ xử lý xong yêu cầu, nó lại cắt phản hồi thành hàng loạt `Packet`, đóng gói qua 4 lớp rồi gửi ngược về máy bạn. Tổng thời gian đi từ máy bạn tới `Server` và quay ngược về tới tay bạn chính là **`RTT` (Round-Trip Time)**. Sang tab Thực hành, bạn sẽ tự dùng `ping` và `tracert` để nhìn thấy từng `Router` thật trên máy Windows!',
      visibleNodes: ['client', 'home', 'isp', 'cable', 'server'],
      packets: [
        { from: 'server', to: 'cable', type: 'response', label: 'Response #1..N' },
        { from: 'cable', to: 'isp', type: 'response', label: 'Response #1..N' },
        { from: 'isp', to: 'home', type: 'response', label: 'Response #1..N' },
        { from: 'home', to: 'client', type: 'response', label: 'Hiện trang web!' },
      ],
      metrics: { 'Khái niệm cốt lõi': 'Packet · Hop · RTT', 'Bài tiếp theo': '1.2 IP, Subnet & NAT' },
    },
  ],
  theory: {
    intro:
      'Để hiểu mọi công nghệ web về sau (HTTP, HTTPS, WebSocket, CDN, Load Balancer), bạn cần nắm chắc bản chất vật lý và kiến trúc phân lớp của Internet. Đừng lo nếu bạn thấy nhiều từ tiếng Anh mới — hãy đọc ví dụ "gửi bộ bàn ghế chuyển nhà" dưới đây trước, mọi thứ sẽ rõ như ban ngày.',
    beginnerAnalogy: {
      headline: 'Internet hoạt động y hệt hệ thống chuyển phát nhanh tháo rời thành nhiều thùng đánh số!',
      story:
        'Giả sử bạn ở Hà Nội muốn gửi một bộ bàn ghế gỗ cồng kềnh vào cho bạn ở Singapore.\n- Nếu bạn thuê nguyên 1 xe tải siêu trường chặn kín cả cao tốc cho riêng mình (giống kiểu chuyển mạch kênh của điện thoại bàn thời xưa), đường sẽ tắc nghẽn và cực kỳ lãng phí.\n- Thay vào đó, công ty chuyển phát **tháo rời bộ bàn ghế ra thành 50 thùng carton nhỏ đánh số `1/50`, `2/50`...** (`Packet`). Trên mỗi thùng đều dán nhãn **địa chỉ người nhận + địa chỉ người gửi** (`Header`).\n- 50 thùng này đi chung xe với hàng hóa của hàng triệu người khác qua nhiều **bưu cục trung chuyển** (`Router`). Nếu cao tốc A bị sạt lở, bưu cục lập tức đẩy các thùng tiếp theo sang cao tốc B! Khi cả 50 thùng tới Singapore, bạn của bạn nhìn số `1/50 → 50/50` để lắp lại thành bộ bàn ghế nguyên vẹn!',
      mapping: [
        {
          realLife: 'Người đặt mua hàng & Cửa hàng mở cửa 24/7',
          techConcept: '`Client` & `Server`',
          meaning: 'Trình duyệt/app trên máy bạn là Client (chủ động gửi yêu cầu); máy chủ Shopee/Google là Server (chờ và phục vụ 24/7).',
        },
        {
          realLife: '50 thùng carton nhỏ đánh số 1/50..50/50',
          techConcept: '`Packet` (Gói tin)',
          meaning: 'Mọi trang web, ảnh hay video đều bị cắt nhỏ (~1.500 bytes/gói) để đi xen kẽ chung sợi cáp quang với hàng triệu người.',
        },
        {
          realLife: 'Các bưu cục trung chuyển dọc tuyến đường',
          techConcept: '`Router` (Bộ định tuyến) & Hop',
          meaning: 'Thiết bị đọc địa chỉ đích trên từng gói tin rồi quyết định đẩy nó sang nhánh cáp tiếp theo nào nhanh và thông thoáng nhất.',
        },
        {
          realLife: 'Bỏ thư vào phong bì → bỏ vào thùng hàng → xếp lên máy bay',
          techConcept: 'Đóng gói 4 lớp TCP/IP (Encapsulation)',
          meaning: 'Nội dung web (HTTP) bọc trong lớp đảm bảo đủ thùng (TCP), bọc trong địa chỉ nhà (IP), rồi truyền bằng sóng Wi-Fi/cáp quang (Link).',
        },
        {
          realLife: 'Số làn đường cao tốc vs Thời gian 1 xe chạy khứ hồi',
          techConcept: 'Bandwidth (Băng thông) vs `RTT` (Độ trễ)',
          meaning: 'Băng thông quyết định tải file nặng nhanh cỡ nào; còn `RTT` thấp quyết định cảm giác bấm web "nhảy ra ngay lập tức".',
        },
      ],
    },
    sections: [
      {
        heading: '1. Bản chất vật lý: Tại sao "gói cước 300 Mbps" vẫn có thể thấy web chậm?',
        paragraphs: [
          'Đây là khái niệm quan trọng nhất mà cả người mới lẫn nhiều lập trình viên hay nhầm lẫn: **Băng thông (Bandwidth)** hoàn toàn khác với **Độ trễ (`RTT` — Round-Trip Time)**.',
          'Hãy hình dung đường cao tốc nối Hà Nội và Singapore: **Băng thông (Mbps)** là *số làn xe* trên đường — càng nhiều làn thì bạn càng chở được nhiều dữ liệu song song (tải file 4 GB cực nhanh). Còn **Độ trễ (`RTT`, tính bằng ms)** là *thời gian một chiếc xe máy chạy từ Hà Nội sang Singapore rồi quay ngược về Hà Nội*.',
          'Ánh sáng truyền trong lõi thủy tinh của sợi cáp quang đạt vận tốc khoảng **200.000 km/giây** (bằng 2/3 tốc độ ánh sáng trong chân không). Do đó về mặt vật lý thuần túy, gói tin đi từ Hà Nội sang Mỹ (~14.000 km) và quay về (~28.000 km) không bao giờ nhanh hơn ~140 ms (thực tế cộng thời gian xử lý qua 15 Router là **180–230 ms**).',
          'Dù bạn nâng cấp gói cước từ 100 Mbps lên 10.000 Mbps, `RTT` đi Mỹ vẫn là ~200 ms! Vì mở một trang web cần 3–5 lượt hỏi đáp ngắn liên tiếp (DNS, TCP, TLS, HTTP), **`RTT` mới là yếu tố quyết định độ mượt của website**.',
        ],
      },
      {
        heading: '2. Chuyển mạch gói (Packet Switching), MTU và giới hạn 1.500 bytes',
        paragraphs: [
          'Tại sao chuẩn Ethernet lại giới hạn kích thước tối đa một gói tin (`MTU` — Maximum Transmission Unit) ở đúng **1.500 bytes** thay vì làm hẳn 1 MB cho đỡ phải cắt ghép nhiều lần? Có 2 lý do kỹ thuật sống còn theo tư duy nguyên lý gốc:',
          'Thứ nhất, **giảm chi phí gửi lại khi nhiễu đường truyền**: nếu một gói tin 1 MB bị hỏng chỉ 1 bit do nhiễu sóng Wi-Fi, máy phải vứt bỏ và gửi lại toàn bộ 1 MB. Với gói 1.500 bytes, lỗi chỉ ảnh hưởng 1 mảnh nhỏ xíu. Thứ hai, **giảm độ trễ xếp hàng (Serialization Delay)**: trên đường truyền chia sẻ, nếu ai đó đẩy 1 gói khổng lồ 1 MB, hàng trăm gói thoại Zalo/game nhỏ bé phía sau phải chờ gói đó chui hết qua cổng Router mới tới lượt.',
        ],
        bullets: [
          'Mỗi gói tin gồm 2 phần: **Header** (nhãn điều khiển: địa chỉ nguồn/đích, số thứ tự, mã kiểm lỗi) và **Payload** (dữ liệu thật).',
          'Với Ethernet chuẩn (`MTU = 1.500 bytes`), trừ `20 bytes` IP Header và `20 bytes` TCP Header, mỗi gói chứa tối đa **`1.460 bytes` dữ liệu thật (`MSS`)**.',
          'Mô hình **Client–Server** chiếm 95% lưu lượng web, nhưng Internet còn có mô hình **Peer-to-Peer (P2P)** nơi mỗi máy vừa là Client vừa là Server (ví dụ BitTorrent, gọi trực tiếp WebRTC).',
        ],
      },
      {
        heading: '3. Đối chiếu mô hình TCP/IP (4 lớp thực tế) và OSI (7 lớp lý thuyết)',
        paragraphs: [
          'Trong sách giáo khoa đại học bạn thường gặp mô hình OSI 7 lớp, còn ngoài thực tế toàn bộ Internet chạy theo mô hình **TCP/IP 4 lớp** gọn gàng hơn. Mỗi lớp cung cấp dịch vụ cho lớp ngay trên nó và giấu sạch chi tiết phức tạp bên dưới:',
        ],
        table: {
          headers: ['Lớp TCP/IP', 'Tương ứng OSI', 'Đơn vị dữ liệu', 'Nhiệm vụ cốt lõi & Giao thức tiêu biểu'],
          rows: [
            ['**4. Application**', 'Application, Presentation, Session', 'Message / Stream', 'Ngôn ngữ giao tiếp giữa các phần mềm: HTTP, HTTPS, DNS, WebSocket, SMTP'],
            ['**3. Transport**', 'Transport', 'Segment (TCP) / Datagram (UDP)', 'Chọn đúng ứng dụng (`Port`), đảm bảo đủ & đúng thứ tự (`TCP`) hoặc siêu nhanh (`UDP`)'],
            ['**2. Internet**', 'Network', 'Packet', 'Gắn địa chỉ toàn cầu (`IPv4`/`IPv6`) và dẫn đường qua hàng loạt `Router` (`ICMP` ping)'],
            ['**1. Link**', 'Data Link, Physical', 'Frame / Bit', 'Biến bit 0/1 thành sóng Wi-Fi (802.11), xung điện dây LAN (Ethernet) hoặc tia sáng cáp quang'],
          ],
        },
      },
      {
        heading: '4. Giải phẫu Encapsulation (Đóng gói) và cơ chế TTL của lệnh tracert',
        paragraphs: [
          'Khi bạn truy cập `https://shopee.vn`, dữ liệu đi qua 4 lớp giống búp bê Nga Matryoshka. Ở chiều gửi, mỗi lớp dán thêm phần tiêu đề (`Header`) vào phía trước; ở chiều nhận, mỗi lớp bóc đúng phần tiêu đề của mình rồi chuyển phần ruột lên lớp trên.',
          'Đặc biệt, trong `IP Header` có một trường tên là **`TTL` (Time To Live — số bước nhảy tối đa)**, thường bắt đầu từ `64` hoặc `128`. Mỗi khi gói tin đi qua 1 `Router`, `Router` trừ `TTL` đi 1. Nếu `TTL` tụt về `0`, `Router` hủy gói tin và gửi báo lỗi `ICMP Time Exceeded` về cho máy bạn (chống gói tin chạy vòng lặp vô tận trên Internet).',
          'Lệnh **`tracert`** lợi dụng đúng cơ chế này: nó cố tình gửi gói với `TTL=1` để ép Router #1 lộ mặt, rồi `TTL=2` để Router #2 lộ mặt, cứ thế vẽ ra toàn bộ bản đồ đường đi!',
        ],
        code: {
          language: 'text',
          caption: 'Cấu trúc byte thật của 1 khung truyền Ethernet (MTU 1.500 bytes) đi qua dây mạng / Wi-Fi',
          content: `+----------------+-------------+-------------+--------------------------------+---------+
| Ethernet Hdr   | IP Header   | TCP Header  |     HTTP Payload (dữ liệu)     |   FCS   |
|   14 bytes     |  20 bytes   |  20 bytes   |      tối đa 1.460 bytes        | 4 bytes |
| (MAC nguồn/đích)|(IP nguồn/đích, TTL) |(Port, Seq/Ack)| (GET /index.html ...)  |(Kiểm lỗi)|
+----------------+-------------+-------------+--------------------------------+---------+
  ▲ Lớp 1: Link    ▲ Lớp 2: IP   ▲ Lớp 3: TCP           ▲ Lớp 4: App`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Phân mảnh gói tin (IP Fragmentation) & Bẫy Path MTU Blackhole',
        scenario: 'Server gửi gói tin 1.500 bytes có bật cờ `DF` (Don\'t Fragment), nhưng một đường hầm VPN doanh nghiệp hoặc cáp PPPoE giữa đường chỉ cho phép `MTU = 1.492` hoặc `1.400 bytes`, đồng thời tường lửa vô tình chặn gói báo lỗi `ICMP Fragmentation Needed`.',
        impact: 'Lệnh `ping` vẫn chạy, kết nối TCP bắt tay thành công (gói `SYN` rất nhỏ), nhưng hễ tải trang web hoặc gửi JSON lớn hơn 1.400 bytes là kết nối **treo cứng không hồi đáp**.',
        mitigation: 'Bật tính năng **MSS Clamping** trên Router/VPN để tự hạ kích thước gói TCP xuống `1.360–1.452 bytes`, và không chặn mù quáng gói ICMP loại 3 mã 4 (Fragmentation Needed).',
      },
      {
        title: 'Bất đối xứng định tuyến (Asymmetric Routing) & Mất gói từng đợt',
        scenario: 'Chiều đi từ Hà Nội sang Singapore đi qua tuyến cáp thẳng (35 ms), nhưng chiều về bị nhà mạng lái vòng qua Hồng Kông (95 ms) hoặc đi qua một cổng Router đang nghẽn 5% mất gói.',
        impact: 'Dù gói cước đo Speedtest trong nước đạt 300 Mbps, người dùng mở ứng dụng quốc tế vẫn thấy giật cục và tải trang mất vài giây vì TCP liên tục phanh gấp khi thấy mất gói.',
        mitigation: 'Dùng `tracert` / `pathping` trên Windows (hoặc `mtr` trên Linux) để đo độ trễ và mất gói từng chặng thay vì chỉ nhìn con số Speedtest.',
      },
      {
        title: 'Gói tin đến sai thứ tự (Out-of-order Delivery) khi mạng cân bằng tải đa tuyến',
        scenario: 'Nhà mạng dùng ECMP (Equal-Cost Multi-Path) đẩy Gói #1 đi cáp A (40 ms) và Gói #2 đi cáp B (32 ms) khiến Gói #2 tới máy chủ trước Gói #1.',
        impact: 'Nếu ứng dụng tự chạy trực tiếp trên giao thức không sắp xếp (như `UDP` thô), dữ liệu ghép lại sẽ bị đảo lộn hoàn toàn.',
        mitigation: 'Dùng `TCP` (tự sắp xếp đúng thứ tự theo Sequence Number) hoặc tự gắn số thứ tự và bộ đệm Jitter Buffer ở tầng ứng dụng khi dùng `UDP`.',
      },
      {
        title: 'Router chặn ICMP khiến tracert hiện toàn dấu sao (* * *)',
        scenario: 'Bạn chạy `tracert -d google.com` và thấy các dòng 4, 5, 6 hiện `* * * Request timed out`, nhưng dòng 7 trở đi vẫn hiện IP và thời gian bình thường.',
        impact: 'Người mới tưởng mạng bị đứt ở chặng số 4 nên báo nhầm sự cố.',
        mitigation: 'Nhiều Router lõi của nhà mạng tắt phản hồi ICMP để tránh bị tấn công quá tải CPU nhưng vẫn chuyển tiếp gói tin bình thường. Chỉ lo ngại khi mất gói kéo dài từ một chặng cho tới tận đích cuối.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khi khách hàng báo "web chậm quá"',
        junior: 'Mở Speedtest thấy 250 Mbps rồi vội kết luận "mạng cực nhanh, chắc do máy khách yếu".',
        senior: 'Phân biệt ngay **Băng thông (Bandwidth)** với **Độ trễ (`RTT`) + Mất gói (Packet Loss)**. Đường truyền 250 Mbps nhưng `RTT` 220 ms + mất 3% gói sẽ duyệt web chậm hơn nhiều so với đường 20 Mbps có `RTT` 10 ms.',
      },
      {
        topic: 'Chẩn đoán máy tính không vào được mạng',
        junior: 'Thấy 4 vạch Wi-Fi nhưng không vào được Google → xóa lịch sử Chrome, tắt đi bật lại máy tính hoặc cài lại Windows.',
        senior: 'Đi tuần tự từ Lớp 1 lên Lớp 4: `ipconfig` (Lớp 1–2) → `ping <Gateway>` (LAN) → `ping 8.8.8.8` (Internet/ISP) → `nslookup google.com` (Lớp 4 DNS). Khoanh vùng thủ phạm trong 30 giây.',
      },
      {
        topic: 'Chọn vị trí đặt máy chủ cho sản phẩm ở Việt Nam',
        junior: 'Thuê máy chủ rẻ nhất ở bờ Đông nước Mỹ (`us-east-1`) để tiết kiệm vài chục USD/tháng.',
        senior: 'Tính chi phí tốc độ ánh sáng: Hà Nội ↔ Mỹ tối thiểu ~200 ms/RTT (gấp 6 lần Singapore, gấp 20 lần Hà Nội/TP.HCM), làm tăng độ trễ toàn bộ hệ thống và chịu rủi ro cao mỗi mùa đứt cáp quang biển.',
      },
      {
        topic: 'Đọc kết quả lệnh ping khi kiểm tra máy chủ',
        junior: 'Thấy `ping server.com` bị `Request timed out` liền báo động đỏ "Server chết rồi!".',
        senior: 'Biết nhiều máy chủ production và AWS EC2 mặc định tắt phản hồi ICMP (`ping`) ở tường lửa để tăng bảo mật — luôn xác minh chéo bằng `curl.exe -I https://...` ở cổng 443.',
      },
    ],
    myths: [
      {
        myth: 'Wi-Fi chính là Internet — cứ thấy 4 vạch Wi-Fi là chắc chắn có mạng.',
        truth:
          'Wi-Fi chỉ là Lớp 1 (Link) nối điện thoại/laptop tới cục `Router` trong phòng (phạm vi vài mét). Bạn hoàn toàn có thể thấy 4 vạch Wi-Fi căng đét nhưng vẫn mất Internet nếu dây cáp quang từ `Router` ra nhà mạng (`ISP`) bị đứt!',
      },
      {
        myth: 'Dữ liệu Internet xuyên quốc gia chủ yếu bay qua vệ tinh ngoài vũ trụ.',
        truth:
          'Hơn **98% lưu lượng Internet quốc tế** đi qua hệ thống **cáp quang biển** đặt dưới đáy đại dương (như APG, AAG, AAE-1, ADC). Vệ tinh (như Starlink) chỉ phục vụ vùng sâu, tàu biển, máy bay và chiếm tỷ trọng rất nhỏ.',
      },
      {
        myth: 'Nâng gói cước Internet từ 100 Mbps lên 1 Gbps sẽ giúp chơi game ở server Mỹ hết giật lag.',
        truth:
          'Game online chỉ dùng băng thông rất nhỏ (chưa tới 1 Mbps), thứ làm game giật lag là **độ trễ `RTT` (ping cao)** và **mất gói**. Nâng băng thông không làm ánh sáng chạy nhanh hơn qua Thái Bình Dương!',
      },
      {
        myth: 'Mô hình OSI 7 lớp là thứ Internet đang chạy ngoài đời thật.',
        truth:
          'OSI 7 lớp là mô hình tham chiếu lý thuyết giúp giảng dạy và chuẩn hóa thuật ngữ (như "Layer 4 Load Balancer", "Layer 7 Firewall"). Thực tế Internet vận hành theo bộ giao thức **TCP/IP 4 lớp**.',
      },
    ],
    references: [
      { label: 'RFC 1122 — Requirements for Internet Hosts (TCP/IP Architecture)', url: 'https://datatracker.ietf.org/doc/html/rfc1122' },
      { label: 'MDN — How the Internet works', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_the_Internet_works' },
      { label: 'Submarine Cable Map — Bản đồ cáp quang biển toàn cầu', url: 'https://www.submarinecablemap.com/' },
      { label: 'Cloudflare Learning — What is a Packet?', url: 'https://www.cloudflare.com/learning/network-layer/what-is-a-packet/' },
    ],
  },
  realWorld: [
    {
      app: 'Cáp quang biển Việt Nam (APG / AAG / AAE-1)',
      tag: 'Hạ tầng thật',
      title: 'Vì sao đứt cáp quang biển thì YouTube/Discord chậm, còn VNExpress hay Vietcombank vẫn nhanh?',
      story:
        'Máy chủ của VNExpress, Shopee VN hay ngân hàng nội địa đặt ngay tại trung tâm dữ liệu ở Hà Nội và TP.HCM (hoặc có máy chủ biên ngay trong nước), nên gói tin chỉ đi loanh quanh qua các `Router` nội địa (`RTT` chỉ **5–15 ms**, ~6–8 hops). Ngược lại, dịch vụ có máy chủ gốc ở Mỹ hay châu Âu bắt buộc phải đi qua các tuyến cáp quang biển quốc tế; khi 1–2 tuyến gặp sự cố, toàn bộ lưu lượng dồn sang tuyến còn lại làm `RTT` nhảy từ 180 ms lên 350 ms kèm tỷ lệ mất gói 5–10%.',
      takeaway: 'Khoảng cách vật lý và tuyến cáp định tuyến quyết định trực tiếp độ mượt bạn cảm nhận, chứ không chỉ con số Mbps trên hợp đồng mạng.',
    },
    {
      app: 'Mạng gia đình & Văn phòng',
      tag: 'Chẩn đoán 4 lớp',
      title: '4 vạch Wi-Fi căng đét nhưng không mở được web — kỹ sư khoanh vùng trong 30 giây ra sao?',
      story:
        '4 vạch Wi-Fi chỉ chứng tỏ Lớp 1 (sóng giữa máy bạn và Router nhà) đang tốt. Kỹ sư chạy lần lượt: `ipconfig` xem đã có IP `192.168.x.x` chưa → `ping 192.168.1.1` (tới Router nhà, ~2 ms) → `ping 8.8.8.8` (ra Internet qua ISP, ~25 ms). Nếu `192.168.1.1` chạy mà `8.8.8.8` rớt, 100% lỗi nằm ở dây cáp quang hoặc nhà mạng ISP; nếu `8.8.8.8` chạy mà mở `google.com` lỗi thì thủ phạm là `DNS`!',
      takeaway: 'Hiểu 4 lớp TCP/IP biến việc sửa mạng từ "tắt bật lại cầu may" thành quy trình khoa học chính xác tuyệt đối.',
    },
    {
      app: 'Netflix Open Connect & Shopee CDN',
      tag: 'Kiến trúc quy mô lớn',
      title: 'Tại sao xem phim 4K trên Netflix ở Việt Nam vẫn mượt ngay cả khi đứt cáp biển?',
      story:
        'Nếu hàng triệu người Việt Nam cùng kéo phim 4K trực tiếp từ máy chủ ở Mỹ qua cáp quang biển, đường truyền quốc tế sẽ tắc cứng tức thì. Netflix đặt sẵn các tủ máy chủ chứa sẵn phim (Open Connect Appliances) **ngay bên trong hạ tầng của Viettel, VNPT, FPT tại Việt Nam**. Nhờ vậy các gói tin phim chỉ nhảy qua 3–5 hop nội địa với `RTT < 10 ms` thay vì vượt đại dương!',
      takeaway: 'Kéo dữ liệu lại gần người dùng (CDN / Edge Server) là vũ khí số 1 để đánh bại giới hạn tốc độ ánh sáng.',
    },
  ],
  lab: {
    summary: 'Dùng `ping`, `tracert` và `ipconfig` ngay trên Windows PowerShell (và thử mô phỏng **Hành trình gói tin** ở phía trên) để tận mắt nhìn thấy từng Router (hop) và so sánh độ trễ nội địa vs quốc tế.',
    tools: ['PowerShell', 'ipconfig', 'ping', 'tracert'],
    steps: [
      {
        title: 'Bước 1: Kiểm tra Lớp 1–2 — Xem địa chỉ IP nội bộ và Router nhà bạn',
        instruction: 'Mở PowerShell (hoặc bấm **Chạy thử ngay** trong Terminal mô phỏng) và chạy `ipconfig` để tìm dòng `Default Gateway` — đó chính là địa chỉ IP của cục Router Wi-Fi nhà bạn (thường là `192.168.1.1`).',
        command: 'ipconfig',
        expectedOutput: 'Wireless LAN adapter Wi-Fi:\n   IPv4 Address. . . . . . . . . . . : 192.168.1.10\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 192.168.1.1',
      },
      {
        title: 'Bước 2: Đo độ trễ (RTT) tới máy chủ Google DNS `8.8.8.8`',
        instruction: 'Chạy `ping 8.8.8.8` để gửi 4 gói tin `ICMP` ra Internet và đọc cột `time=...ms` (chính là `RTT` 1 vòng khứ hồi) cùng phần trăm `Lost`.',
        command: 'ping 8.8.8.8',
        expectedOutput: 'Pinging 8.8.8.8 with 32 bytes of data:\nReply from 8.8.8.8: bytes=32 time=24ms TTL=116\nReply from 8.8.8.8: bytes=32 time=25ms TTL=116\nPackets: Sent = 4, Received = 4, Lost = 0 (0% loss)',
        tip: 'Để ý giá trị `TTL=116`: máy chủ Google bắt đầu với TTL=128, gói tin đi qua 12 Router (128 - 116 = 12 hops) mới về tới máy bạn!',
      },
      {
        title: 'Bước 3: Lần theo từng Router (Hop) trên đường tới `google.com`',
        instruction: 'Chạy `tracert -d -h 15 google.com` để liệt kê từng bộ định tuyến trên đường đi. Dòng số `1` luôn là Router nhà bạn, dòng `2–3` là hệ thống của nhà mạng ISP!',
        command: 'tracert -d -h 15 google.com',
        expectedOutput: 'Tracing route to google.com [142.250.199.78]\n  1     2 ms     1 ms     1 ms  192.168.1.1\n  2     5 ms     4 ms     5 ms  113.190.0.1\n  3    18 ms    17 ms    19 ms  203.162.x.x\n  ...\n 10    32 ms    31 ms    32 ms  142.250.199.78',
        tip: 'Cờ `-d` tắt tra cứu tên miền ngược giúp lệnh chạy nhanh hơn gấp nhiều lần. Nếu vài dòng hiện `* * *` thì đó chỉ là Router tắt phản hồi ICMP, không phải đứt mạng.',
      },
      {
        title: 'Bước 4: So sánh trực tiếp độ trễ (RTT) nội địa vs quốc tế',
        instruction: 'Chạy ping tới `vnexpress.net` (đặt tại Việt Nam) và `github.com` (đặt ở nước ngoài) để tự kiểm chứng tác động của khoảng cách địa lý lên `RTT`.',
        command: 'ping -n 3 vnexpress.net; ping -n 3 github.com',
        expectedOutput: 'Reply from 111.65.250.2: bytes=32 time=9ms TTL=56\n...\nReply from 20.205.243.166: bytes=32 time=38ms TTL=112',
      },
    ],
    reflectionQuestions: [
      'Ở lệnh `tracert`, chặng số 1 có địa chỉ IP gì và mất bao nhiêu ms? Nó là thiết bị vật lý nào trong nhà bạn?',
      'Vì sao độ trễ `RTT` tới `vnexpress.net` thường nhỏ hơn nhiều so với một máy chủ đặt tại Mỹ?',
      'Nếu bạn chạy `ping 8.8.8.8` nhận được phản hồi bình thường nhưng không mở được bất kỳ tên miền nào, lỗi nằm ở lớp nào của mô hình TCP/IP?',
    ],
  },
  quiz: [
    {
      id: 'm1-01-q1',
      kind: 'single',
      prompt: 'Ưu điểm cốt lõi của chuyển mạch gói (Packet Switching) so với chuyển mạch kênh cổ điển là gì?',
      options: [
        'Dành riêng một đường cáp cố định suốt phiên gọi để đảm bảo không bao giờ mất gói',
        'Chia sẻ chung đường truyền và tự định tuyến vòng khi một nhánh hỏng',
        'Truyền toàn bộ tệp tin nguyên khối không cần cắt nhỏ nên giảm kích thước Header',
        'Loại bỏ hoàn toàn nhu cầu dùng Router trung gian giữa máy khách và máy chủ',
      ],
      correctIndex: 1,
      explanation: 'Chia dữ liệu thành từng gói độc lập giúp hàng triệu người xen kẽ trên cùng một tuyến cáp, đồng thời Router có thể định tuyến vòng qua nhánh bị đứt. Mất gói vẫn có thể xảy ra và tốc độ ánh sáng vẫn tạo ra độ trễ > 0 ms.',
    },
    {
      id: 'm1-01-q2',
      kind: 'single',
      prompt: 'Trong mô hình TCP/IP 4 lớp, các giao thức HTTP, HTTPS và DNS nằm ở lớp nào?',
      options: [
        'Lớp 1: Link (Liên kết vật lý)',
        'Lớp 2: Internet (Định tuyến gói)',
        'Lớp 3: Transport (Truyền tải đầu cuối)',
        'Lớp 4: Application',
      ],
      correctIndex: 3,
      explanation: 'HTTP, HTTPS, DNS, WebSocket, SMTP đều là giao thức tầng Ứng dụng (Application). Transport là TCP/UDP, Internet là IP/ICMP, Link là Wi-Fi/Ethernet.',
    },
    {
      id: 'm1-01-q3',
      kind: 'incident',
      context: 'Laptop của đồng nghiệp báo Wi-Fi đầy 4 vạch. Bạn chạy `ping 192.168.1.1` (Router nhà) thấy phản hồi 2 ms, nhưng chạy `ping 8.8.8.8` liên tục báo `Request timed out`.',
      prompt: 'Đoạn nào trên hành trình mạng đang gặp sự cố?',
      options: [
        'Hệ thống DNS của nhà mạng bị lỗi nên không phân giải được `8.8.8.8`',
        'Kết nối Wi-Fi giữa laptop và cục Router trong phòng bị đứt quãng',
        'Đường truyền từ Router nhà ra nhà mạng ISP / Internet',
        'Tường lửa máy chủ Google chặn toàn bộ lưu lượng HTTP từ Việt Nam',
      ],
      correctIndex: 2,
      explanation: 'Ping được `192.168.1.1` chứng tỏ Wi-Fi nội bộ (Lớp 1–2 LAN) hoạt động tốt. Không ra được `8.8.8.8` (một địa chỉ IP trực tiếp, không qua DNS) cho thấy đứt gãy nằm giữa Router nhà và nhà mạng ISP.',
    },
    {
      id: 'm1-01-q4',
      kind: 'incident',
      context: 'Một khách hàng tại Hà Nội nâng cấp gói mạng từ 100 Mbps lên 500 Mbps nhưng khi gọi API tới máy chủ công ty đặt tại New York (Mỹ), mỗi lần bấm nút vẫn chậm khoảng 600–800 ms y hệt lúc trước.',
      prompt: 'Nguyên nhân hợp lý nhất giải thích hiện tượng này là gì?',
      options: [
        'Nút thắt nằm ở độ trễ vật lý `RTT` đi Mỹ, không phải băng thông',
        'Gói cước 500 Mbps chỉ tăng tốc tải xuống (download), không tăng tốc gửi API',
        'Kích thước MTU 1.500 bytes quá nhỏ khiến đường truyền 500 Mbps không đạt tối đa',
        'Trình duyệt giới hạn băng thông mỗi tab web tối đa 100 Mbps để chống nghẽn',
      ],
      correctIndex: 0,
      explanation: 'Nâng băng thông (số làn xe) không làm giảm độ trễ vật lý `RTT` (thời gian ánh sáng đi vòng qua nửa Trái Đất). Muốn giảm thời gian phản hồi cần đặt máy chủ/CDN gần Việt Nam hơn (như Singapore/Việt Nam) để giảm `RTT`.',
    },
    {
      id: 'm1-01-q5',
      kind: 'single',
      prompt: 'Lệnh `tracert` trên Windows hoạt động dựa trên trường thông tin nào trong phần đầu gói IP (IP Header)?',
      options: [
        'Trường `MTU` giảm dần từng bước để đo giới hạn kích thước gói ở mỗi chặng',
        'Trường `TTL` tăng dần 1, 2, 3... để từng Router phản hồi',
        'Trường `Protocol` gửi gói dò tới toàn bộ bảng định tuyến của nhà mạng ISP',
        'Trường `Checksum` tính lại ở mỗi Router để ghi nhận địa chỉ MAC trung gian',
      ],
      correctIndex: 1,
      explanation: '`tracert` gửi lần lượt các gói tin có `TTL = 1, 2, 3...`. Mỗi Router giảm TTL đi 1; khi TTL về 0, Router trả về gói `ICMP Time Exceeded`, nhờ đó máy bạn thu được IP và độ trễ của từng chặng.',
    },
    {
      id: 'm1-01-q6',
      kind: 'single',
      prompt: 'Quá trình dữ liệu đi từ Lớp 4 (Application) xuống Lớp 1 (Link) và được mỗi lớp bọc thêm Header riêng được gọi là gì?',
      options: [
        'Fragmentation (Phân mảnh gói tin)',
        'Encapsulation (Đóng gói)',
        'Decapsulation (Giải đóng gói)',
        'Multiplexing (Ghép kênh truyền)',
      ],
      correctIndex: 1,
      explanation: 'Encapsulation (đóng gói) là quá trình mỗi lớp bọc thêm phần tiêu đề điều khiển của nó: HTTP → TCP → IP → Ethernet. Ở bên nhận, quá trình bóc ngược lại gọi là Decapsulation.',
    },
  ],
  interview: [
    {
      question: 'Phân biệt Băng thông (Bandwidth) và Độ trễ (Latency / RTT). Khi tối ưu trải nghiệm mở trang web, yếu tố nào thường quan trọng hơn?',
      answer:
        'Băng thông là lượng dữ liệu tối đa truyền được mỗi giây (Mbps — giống số làn đường cao tốc), còn Độ trễ (`RTT`) là thời gian một gói tin đi từ Client tới Server và quay về (ms — giống chiều dài con đường). Với các trang web thông thường (nhiều yêu cầu nhỏ tuần tự như DNS, TCP, TLS, API JSON), **giảm `RTT`** quan trọng hơn nhiều so với tăng băng thông: sau khoảng 10–20 Mbps, tăng thêm băng thông gần như không làm web mở nhanh hơn, nhưng giảm `RTT` từ 200 ms xuống 30 ms sẽ tăng tốc cảm nhận rõ rệt.',
    },
    {
      question: 'Giải thích ngắn gọn khái niệm Encapsulation (đóng gói) trong mô hình TCP/IP và lý do phải thiết kế phân lớp.',
      answer:
        'Encapsulation là quá trình mỗi lớp TCP/IP bọc thêm tiêu đề (`Header`) riêng của nó khi dữ liệu đi từ trên xuống: dữ liệu ứng dụng (HTTP) được bọc thêm `TCP Header` (Port, Seq/Ack) thành Segment, bọc thêm `IP Header` (IP nguồn/đích, TTL) thành Packet, và bọc thêm `Ethernet/Wi-Fi Header` (địa chỉ MAC) thành Frame. Thiết kế phân lớp giúp tách rời trách nhiệm (Separation of Concerns): ta có thể thay đổi hoàn toàn hạ tầng Lớp 1 (Wi-Fi sang 5G) hay Lớp 4 (HTTP/1.1 sang HTTP/2) mà không phải viết lại các lớp còn lại.',
    },
    {
      question: 'Khách hàng nói "không vào được trang web công ty", bạn mô tả quy trình chẩn đoán từng bước từ tầng thấp lên tầng cao như thế nào?',
      answer:
        'Tôi kiểm tra tuần tự theo 4 lớp TCP/IP: (1) Lớp 1–2 nội bộ: `ipconfig` kiểm tra có IP hợp lệ và Default Gateway không; (2) LAN: `ping <Gateway>` xem kết nối tới Router ổn không; (3) Lớp 2 Internet: `ping 8.8.8.8` và `tracert -d 8.8.8.8` xem đường ra ISP có bị đứt hay mất gói không; (4) Lớp 4 DNS & HTTP: `nslookup <domain>` xem có phân giải ra IP không, sau đó chạy `curl.exe -v https://<domain>` để kiểm tra kết nối TCP cổng 443, chứng chỉ TLS và mã trạng thái HTTP.',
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
      '30% Đúng thứ tự phân lớp TCP/IP từ dưới lên trên (Link/LAN → Router → Internet/ISP → DNS & HTTPS)',
      '25% Câu lệnh chạy thật được trên Windows (ipconfig, ping, tracert, nslookup, curl.exe)',
      '25% Giải thích rõ TẠI SAO bước trước thành công giúp loại trừ nguyên nhân, kèm ngoại lệ ICMP bị chặn',
      '20% Trình bày mạch lạc, ngắn gọn để kỹ thuật viên trực sự cố làm theo được ngay trong 1 phút',
    ],
    sampleSolution: `Bước 1 (Lớp 1–2 · Kiểm tra LAN & IP nội bộ): Chạy ipconfig.
- Thất bại (không có IPv4 hoặc ra 169.254.x.x): Lỗi DHCP hoặc kết nối Wi-Fi/cáp mạng tới Router.
- Thành công (có IP như 192.168.1.x & Gateway 192.168.1.1) → loại trừ lỗi card mạng, sang Bước 2.

Bước 2 (Lớp 2 · Kiểm tra chặng tới Router nhà): Chạy ping 192.168.1.1.
- Thất bại: Sóng Wi-Fi nhiễu, cáp LAN lỏng, hoặc Router nội bộ bị treo.
- Thành công (time < 5ms, 0% loss) → loại trừ mạng nội bộ, sang Bước 3.

Bước 3 (Lớp 2 · Kiểm tra ra Internet/ISP): Chạy ping 8.8.8.8 và tracert -d -h 15 8.8.8.8.
- Thất bại ngay từ hop 2: Đứt đường cáp quang từ Router ra nhà mạng ISP.
- Thành công → đường ra Internet thông suốt, sang Bước 4.

Bước 4 (Lớp 4 · Kiểm tra DNS & HTTPS): Chạy nslookup pay.shop.vn rồi curl.exe -v -I https://pay.shop.vn.
- nslookup lỗi: Sự cố DNS (thử đổi sang 1.1.1.1).
- nslookup ra IP nhưng curl.exe timeout hoặc báo 502/503: Server pay.shop.vn đang gặp sự cố, tường lửa chặn cổng 443, hoặc lỗi Path MTU.
Lưu ý ngoại lệ: Một số mạng công ty chặn gói ICMP nên ping fail không có nghĩa Internet chết — luôn xác nhận chéo bằng curl.exe -I.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao gói tin Ethernet chuẩn lại bị giới hạn ở 1.500 bytes (MTU) mà không làm to luôn 1 MB để đỡ tốn công cắt ghép?',
      expectedPoints: 'Nếu gói 1 MB bị lỗi chỉ 1 bit trên đường truyền, ta phải hủy và gửi lại cả 1 MB (lãng phí lớn). Hơn nữa một gói quá lớn sẽ chiếm dụng đường truyền làm các gói nhỏ của người khác (như gọi thoại/game) phải chờ rất lâu (serialization delay), làm tăng độ trễ toàn mạng.',
    },
    {
      role: 'Security Lead',
      question: 'Gói tin đi qua 12 Router trung gian của nhiều nhà mạng khác nhau — vậy ai đang nhìn thấy nội dung bên trong gói tin của khách hàng?',
      expectedPoints: 'Mọi Router trung gian ĐỀU đọc được IP nguồn/đích (Lớp 2) và Port (Lớp 3) để dẫn đường. Nếu Lớp 4 dùng HTTP thường (không mã hóa), mọi Router đều đọc trộm và chỉnh sửa được toàn bộ dữ liệu! Do đó bắt buộc dùng HTTPS (TLS) để mã hóa hoàn toàn phần Payload.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tuyến cáp quang biển APG vừa đứt khiến mất gói đi Mỹ lên 8%. Khách hàng Việt Nam vào web của ta bị treo liên tục dù băng thông server vẫn dư 90%. Bạn xử lý ngắn hạn và dài hạn thế nào?',
      expectedPoints: 'Ngắn hạn: bật CDN có máy chủ biên (PoP) tại Việt Nam/Singapore để giữ lưu lượng ở gần, tránh đi qua tuyến cáp đứt. Dài hạn: đặt máy chủ/edge tại Việt Nam hoặc Singapore (multi-region) và dùng dịch vụ định tuyến đa nhà mạng (multi-homed BGP).',
    },
  ],
};

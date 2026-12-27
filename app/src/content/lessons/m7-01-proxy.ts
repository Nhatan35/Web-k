import type { Lesson } from '../../types';

export const m7_01_proxy: Lesson = {
  slug: 'm7-01-proxy',
  module: 7,
  order: 1,
  code: '7.1',
  title: 'Proxy & Reverse Proxy',
  subtitle: 'Hiểu rạch ròi Forward Proxy (đại diện ẩn Client) vs Reverse Proxy (Nginx đứng trước bảo vệ Server), TLS Termination, Proxy Buffering và xử lý chuẩn header `X-Forwarded-For`.',
  minutes: 22,
  level: 'intermediate',
  simulator: 'lb-sim',
  practicalGoal: {
    goal: 'Giúp bạn tự tin đặt Nginx làm Reverse Proxy che chắn ứng dụng Node.js/Java/Python trên môi trường thật, cấu hình HTTPS tập trung và xử lý chuẩn IP người dùng mà không dính lỗ hổng giả mạo IP.',
    applications: [
      {
        situation: 'Triển khai nhiều dịch vụ web (Frontend, Node.js API, Python AI) lên 1 VPS với 1 tên miền duy nhất',
        howYouUseIt: 'Cấu hình Nginx lắng nghe cổng `443`, làm TLS Termination tập trung rồi định tuyến `/api/*` sang `:3000`, `/ai/*` sang `:8000` mà không mở cổng ứng dụng ra Internet.',
      },
      {
        situation: 'Debug sự cố Production: khách gặp `502 Bad Gateway`, `504 Gateway Timeout` hoặc vòng lặp `ERR_TOO_MANY_REDIRECTS`',
        howYouUseIt: 'Phân biệt ngay lỗi không kết nối được backend (`502`) vs backend xử lý quá chậm (`504`), kiểm tra `proxy_read_timeout` và bổ sung header `X-Forwarded-Proto $scheme`.',
      },
      {
        situation: 'Xây dựng Rate Limit, Audit Log hoặc chặn IP tấn công phía sau Cloudflare / Nginx',
        howYouUseIt: 'Cấu hình chính xác số hop tin cậy (`trust proxy`) để đọc IP thật từ **phải sang trái** trong `X-Forwarded-For`, ngăn kẻ xấu chèn header giả để vượt Rate Limit.',
      },
    ],
    usedBy: ['Backend Developer', 'DevOps / SRE', 'Full-stack Developer', 'Security Engineer'],
  },
  outcomes: [
    'Phân biệt chính xác bản chất **Forward Proxy** (đại diện Client) và **Reverse Proxy** (đại diện Server) từ góc nhìn mạng',
    'Giải thích cơ chế **TLS Termination**, **TLS Passthrough**, **Re-encryption** và lý do Nginx hấp thụ Slow Client bằng **Proxy Buffering**',
    'Thiết lập cấu hình Nginx Reverse Proxy chuẩn production: ẩn cổng backend (`127.0.0.1`), HTTP/2, nén Gzip và nâng cấp WebSocket',
    'Đọc đúng chuỗi `X-Forwarded-For` / `X-Real-IP` theo quy tắc đếm hop từ phải sang trái để chống lỗ hổng **IP Spoofing**',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Client (Trình duyệt)', sublabel: 'IP: 14.161.22.9', x: 120, y: 230 },
    { id: 'fproxy', kind: 'router', label: 'Forward Proxy', sublabel: 'Ẩn danh / Lọc Client', x: 310, y: 110 },
    { id: 'nginx', kind: 'lb', label: 'Reverse Proxy (Nginx)', sublabel: 'HTTPS :443 (TLS Term.)', x: 520, y: 230 },
    { id: 'app1', kind: 'server', label: 'Node.js API', sublabel: '10.0.1.11:3000 (HTTP)', x: 830, y: 130 },
    { id: 'app2', kind: 'server', label: 'Python Service', sublabel: '10.0.1.12:8000 (HTTP)', x: 830, y: 330 },
    { id: 'attacker', kind: 'attacker', label: 'Kẻ tấn công', sublabel: 'Quét cổng & Slowloris', x: 310, y: 360 },
  ],
  edges: [
    { from: 'browser', to: 'fproxy', label: 'Proxy công ty', dashed: true },
    { from: 'fproxy', to: 'nginx', label: 'Ẩn IP thật Client', dashed: true },
    { from: 'browser', to: 'nginx', label: 'HTTPS :443' },
    { from: 'attacker', to: 'nginx', label: 'Bị chặn / lọc', dashed: true },
    { from: 'nginx', to: 'app1', label: 'HTTP nội bộ /api/*' },
    { from: 'nginx', to: 'app2', label: 'HTTP nội bộ /ai/*' },
  ],
  steps: [
    {
      title: 'Bước 1: Vấn đề khi mở thẳng ứng dụng Node.js/Java ra Internet công cộng',
      shortTitle: 'Lộ Server',
      phase: 'problem',
      body: 'Nếu bạn để Node.js mở thẳng cổng `3000` (`0.0.0.0:3000`) ra Internet: kẻ xấu lập tức biết IP thật, dò phiên bản framework để khai thác lỗi, mở hàng nghìn kết nối rỉ rả (**Slowloris**) làm treo sạch tiến trình, và mỗi dịch vụ nhỏ lại phải tự cài chứng chỉ SSL riêng rất rối.',
      visibleNodes: ['browser', 'attacker', 'app1'],
      highlight: ['attacker', 'app1'],
      packets: [
        { from: 'browser', to: 'app1', type: 'request', label: 'HTTP :3000 (không chuẩn 443)' },
        { from: 'attacker', to: 'app1', type: 'error', label: 'Quét cổng & Slowloris!' },
      ],
      metrics: { 'Rủi ro': 'Lộ IP & cổng ứng dụng', 'Chứng chỉ SSL': 'Mỗi app phải tự quản lý' },
    },
    {
      title: 'Bước 2: Forward Proxy — Người đại diện đứng sát phía Client',
      shortTitle: 'Forward Proxy',
      phase: 'setup',
      body: 'Trước khi bảo vệ Server, hãy phân biệt khái niệm hay bị nhầm nhất: **Forward Proxy**. Nó nằm sát phía người dùng (mạng công ty, trường học, VPN). Client chủ động gửi request nhờ Forward Proxy đi lấy trang web giúp — nhờ đó **che giấu IP thật của Client** hoặc giúp công ty kiểm soát nhân viên truy cập web nào.',
      visibleNodes: ['browser', 'fproxy', 'nginx'],
      highlight: ['fproxy'],
      packets: [
        { from: 'browser', to: 'fproxy', type: 'request', label: 'Nhờ tải shop.vn giúp tôi' },
        { from: 'fproxy', to: 'nginx', type: 'request', label: 'IP nguồn = IP Forward Proxy' },
      ],
      metrics: { 'Đứng phía nào?': 'Phía Client', 'Che giấu ai?': 'Ẩn IP & danh tính Client' },
    },
    {
      title: 'Bước 3: Reverse Proxy (Nginx) — Tấm khiên đứng sát phía Server',
      shortTitle: 'Reverse Proxy',
      phase: 'solution',
      body: 'Ngược lại hoàn toàn, **Reverse Proxy** (như Nginx, HAProxy, Envoy, Caddy) đứng ngay trước cửa cụm máy chủ. Trình duyệt chỉ biết duy nhất tên miền `shop.vn` (trỏ vào Nginx ở cổng `443`), **hoàn toàn mù tịt** về IP nội bộ `10.0.1.11:3000`, hệ điều hành hay số lượng server đang chạy phía sau!',
      visibleNodes: ['browser', 'nginx', 'app1', 'attacker'],
      highlight: ['nginx'],
      packets: [
        { from: 'browser', to: 'nginx', type: 'request', label: 'HTTPS https://shop.vn:443' },
        { from: 'nginx', to: 'app1', type: 'request', label: 'Chuyển nội bộ → 10.0.1.11:3000' },
        { from: 'attacker', to: 'nginx', type: 'error', label: 'Nginx chặn & giới hạn tốc độ' },
      ],
      metrics: { 'Đứng phía nào?': 'Phía Server', 'IP Backend': 'Khóa kín trong mạng LAN/VPC' },
      callouts: [
        {
          kind: 'key',
          text: 'Quy tắc vàng: Ứng dụng backend chỉ lắng nghe trên **`127.0.0.1`** hoặc mạng riêng VPC bị khóa Firewall, ép **100% lưu lượng bắt buộc đi qua Nginx**.',
        },
      ],
    },
    {
      title: 'Bước 4: Định tuyến theo đường dẫn (Path Routing) gom nhiều dịch vụ chung 1 tên miền',
      shortTitle: 'Định tuyến URL',
      phase: 'solution',
      body: 'Một hệ thống thật hiếm khi viết bằng duy nhất 1 ngôn ngữ. Reverse Proxy đọc đường dẫn URL và tự chia việc: mọi request `/api/*` chuyển về **Node.js (`:3000`)**, còn `/ai/*` chuyển sang **Python FastAPI (`:8000`)**. Trình duyệt thấy cả hai cùng chung nguồn `https://shop.vn` nên không bao giờ vướng lỗi **CORS**!',
      visibleNodes: ['browser', 'nginx', 'app1', 'app2'],
      highlight: ['nginx', 'app1', 'app2'],
      packets: [
        { from: 'browser', to: 'nginx', type: 'request', label: 'GET /api/cart & POST /ai/suggest' },
        { from: 'nginx', to: 'app1', type: 'request', label: '/api/* → Node.js :3000' },
        { from: 'nginx', to: 'app2', type: 'request', label: '/ai/* → Python :8000' },
      ],
      metrics: { 'Số tên miền': 'Chỉ 1 (shop.vn)', 'Lỗi CORS': 'Loại bỏ hoàn toàn cùng origin' },
    },
    {
      title: 'Bước 5: TLS Termination — Giải mã HTTPS tập trung ngay tại cửa ngõ Nginx',
      shortTitle: 'TLS Term.',
      phase: 'solution',
      body: 'Bắt tay TLS 1.3 và mã hóa/giải mã AES tốn rất nhiều CPU. Nginx làm **TLS Termination**: đứng ra bắt tay HTTPS với trình duyệt ngoài Internet, giải mã gói tin tại cổng `443`, rồi chuyển tiếp bằng HTTP thuần siêu nhẹ trong mạng nội bộ riêng tư tới backend. Khi cần gia hạn chứng chỉ SSL, bạn chỉ cập nhật đúng 1 nơi!',
      visibleNodes: ['browser', 'nginx', 'app1'],
      highlight: ['nginx'],
      packets: [
        { from: 'browser', to: 'nginx', type: 'syn', label: 'HTTPS mã hóa TLS 1.3' },
        { from: 'nginx', to: 'app1', type: 'request', label: 'HTTP thuần (rất nhẹ trong VPC)' },
        { from: 'app1', to: 'nginx', type: 'response', label: 'JSON phản hồi' },
        { from: 'nginx', to: 'browser', type: 'response', label: 'Nginx mã hóa TLS trả về' },
      ],
      metrics: { 'Quản lý SSL': 'Tập trung tại 1 điểm', 'CPU Backend': 'Dành trọn cho nghiệp vụ' },
      callouts: [
        {
          kind: 'good',
          text: 'Lưu ý: Trong hệ thống ngân hàng hoặc tuân thủ chuẩn bảo mật **PCI-DSS / Zero Trust**, đoạn từ Nginx vào Backend vẫn tiếp tục mã hóa lần 2 (**TLS Re-encryption / mTLS**).',
        },
      ],
    },
    {
      title: 'Bước 6: Proxy Buffering — Hấp thụ khách mạng 3G chậm để giải phóng Backend',
      shortTitle: 'Proxy Buffer',
      phase: 'solution',
      body: 'Giả sử khách đang ở thang máy sóng 3G yếu, tải ảnh hoặc nhận JSON 2 MB mất tới **15 giây**. Nếu nối thẳng vào Python/Java, một worker nặng 50 MB RAM bị trói chặt suốt 15 giây! Với **Proxy Buffering**, Nginx nhận cực nhanh kết quả từ backend trong **5 ms** để giải phóng backend đi phục vụ người khác, còn Nginx tự từ từ nhỏ giọt về máy khách.',
      visibleNodes: ['browser', 'nginx', 'app1'],
      highlight: ['nginx', 'app1'],
      packets: [
        { from: 'app1', to: 'nginx', type: 'response', label: 'Đẩy trọn 2 MB trong 5 ms → Rảnh ngay!' },
        { from: 'nginx', to: 'browser', type: 'response', label: 'Nginx tự trả từ từ qua 3G (15s)' },
      ],
      metrics: { 'Thời gian giữ Backend': '5 ms (thay vì 15.000 ms)', 'RAM mỗi kết nối Nginx': 'Chỉ ~2–4 KB' },
      callouts: [
        {
          kind: 'changed',
          text: 'Ngoại lệ quan trọng: Với **SSE (Server-Sent Events)** hay **AI Streaming (ChatGPT gõ từng chữ)**, bạn PHẢI tắt `proxy_buffering off;` trên route đó để chữ hiện ra ngay lập tức!',
        },
      ],
    },
    {
      title: 'Bước 7: Hệ quả bất ngờ — Backend bị "mù" IP thật của người dùng!',
      shortTitle: 'Mất IP thật',
      phase: 'problem',
      body: 'Vì Nginx chấm dứt kết nối TCP từ trình duyệt rồi **tự mở một kết nối TCP hoàn toàn mới** tới Node.js, nên khi code backend gọi `req.socket.remoteAddress`, kết quả trả về cho mọi khách hàng khắp Việt Nam đều giống hệt nhau: **`10.0.0.2` (hoặc `127.0.0.1` — chính là IP của Nginx)**! Rate Limit theo IP lập tức khóa nhầm cả nước!',
      visibleNodes: ['browser', 'nginx', 'app1'],
      highlight: ['app1'],
      packets: [
        { from: 'browser', to: 'nginx', type: 'request', label: 'IP thật khách: 14.161.22.9' },
        { from: 'nginx', to: 'app1', type: 'error', label: 'TCP nguồn = 127.0.0.1 (IP Nginx!)' },
      ],
      metrics: { 'IP thật khách': '14.161.22.9', 'Backend nhìn thấy': '127.0.0.1 (Mất dấu!)' },
    },
    {
      title: 'Bước 8: Giải cứu bằng `X-Forwarded-For` & chống bẫy giả mạo IP (IP Spoofing)',
      shortTitle: 'X-Forwarded',
      phase: 'solution',
      body: 'Nginx gắn thêm mảnh giấy định danh gồm `X-Real-IP: 14.161.22.9`, `X-Forwarded-For` và `X-Forwarded-Proto: https`. Tuy nhiên, nếu kẻ xấu cố tình gửi sẵn header giả `X-Forwarded-For: 127.0.0.1`, Nginx sẽ nối IP thật vào **cuối chuỗi**: `127.0.0.1, 203.0.113.55`. Backend PHẢI đọc từ **phải sang trái** đúng bằng số lớp proxy tin cậy!',
      visibleNodes: ['attacker', 'nginx', 'app1'],
      highlight: ['nginx', 'app1'],
      packets: [
        { from: 'attacker', to: 'nginx', type: 'error', label: 'Giả mạo XFF: 127.0.0.1' },
        { from: 'nginx', to: 'app1', type: 'event', label: 'XFF: 127.0.0.1, 203.0.113.55' },
      ],
      metrics: { 'Phần tử bên trái': 'Có thể bị giả mạo!', 'Phần tử bên phải': 'IP thật do Nginx gắn' },
      callouts: [
        {
          kind: 'myth',
          text: 'Sai lầm chết người: Viết `req.headers["x-forwarded-for"].split(",")[0]` để lấy IP khách! Cách này bị kẻ tấn công vượt Rate Limit trong 1 giây bằng lệnh `curl.exe -H "X-Forwarded-For: 1.2.3.4"`.',
        },
      ],
    },
    {
      title: 'Bước 9: Tổng kết — Một mặt tiền sạch đẹp, nhiều sức mạnh đi kèm',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Chỉ với một lớp Nginx Reverse Proxy đứng trước hệ thống, bạn lập tức có trọn bộ: ẩn kiến trúc nội bộ, gom nhiều ngôn ngữ dưới 1 domain, TLS Termination, HTTP/2, nén Gzip/Brotli, Proxy Buffering chống Slow Client, phục vụ ảnh/JS tĩnh cực nhanh và kiểm soát tốc độ truy cập ngay từ vòng ngoài.',
      visibleNodes: ['browser', 'nginx', 'app1', 'app2'],
      highlight: ['nginx'],
      packets: [
        { from: 'browser', to: 'nginx', type: 'request', label: 'HTTPS + HTTP/2 + Brotli' },
        { from: 'nginx', to: 'app1', type: 'request', label: '/api/* + X-Real-IP' },
        { from: 'nginx', to: 'app2', type: 'request', label: '/ai/* + X-Real-IP' },
      ],
      metrics: { 'Forward Proxy': 'Đại diện Client', 'Reverse Proxy': 'Đại diện & bảo vệ Server' },
      callouts: [
        {
          kind: 'good',
          text: 'Ghi nhớ nhanh: **Forward** che cho **người đi hỏi (Client)**, **Reverse** che cho **người trả lời (Server)**.',
        },
      ],
    },
  ],
  theory: {
    intro:
      'Trên môi trường production thực tế, hầu như không bao giờ lập trình viên để ứng dụng Node.js, Python, Go hay Java đón trực tiếp kết nối từ Internet. Luôn có ít nhất một lớp trung gian mang tên **Reverse Proxy** (phổ biến nhất là Nginx, Envoy, HAProxy, Caddy) đứng gác cổng để xử lý bảo mật, mã hóa TLS, đệm gói tin và định tuyến.',
    beginnerAnalogy: {
      headline: 'Forward Proxy giống "anh trợ lý đi mua hộ", còn Reverse Proxy giống "quầy lễ tân tập đoàn"!',
      story:
        '- **Forward Proxy (Trợ lý cá nhân của bạn)**: Bạn không muốn chủ cửa hàng biết mặt mình (hoặc công ty muốn kiểm tra xem nhân viên ra ngoài mua gì). Bạn nhờ anh trợ lý đi mua hàng hộ. Chủ cửa hàng chỉ thấy mặt anh trợ lý — **ẩn danh tính người mua (Client)**.\n- **Reverse Proxy (Quầy lễ tân tập đoàn)**: Khách gọi vào đúng 1 số tổng đài duy nhất `shop.vn`. Cô lễ tân (Nginx) nghe máy, loại bỏ kẻ gọi quấy rối, dịch tiếng Anh sang tiếng Việt (**TLS Termination**), rồi nối máy nội bộ tới đúng phòng Kế toán (`/api/billing`) hay phòng Giao vận (`/api/shipping`). Khách **không bao giờ biết số điện thoại cá nhân hay bàn làm việc của từng nhân viên bên trong (Server)**.\n- **Proxy Buffering (Thư ký ghi trọn lời nhắn)**: Gặp vị khách nói rất chậm (mạng 3G yếu), cô lễ tân kiên nhẫn nghe xong cả câu rồi mới tóm tắt ngắn gọn chuyển vào cho Giám đốc trong 2 giây — tránh làm Giám đốc phải đứng chờ ngoài đường dây.\n- **Header `X-Forwarded-For` (Mảnh giấy ghi số điện thoại thật)**: Khi lễ tân nối máy vào phòng bên trong, điện thoại nội bộ chỉ hiện "Cuộc gọi từ quầy lễ tân". Lễ tân phải đính kèm mảnh giấy ghi rõ *"Khách gọi thật từ số 0901..."* để nhân viên nhận diện đúng người.',
      mapping: [
        { realLife: 'Anh trợ lý đi mua hàng hộ bạn', techConcept: 'Forward Proxy', meaning: 'Đứng phía Client, ẩn IP thật của Client hoặc lọc trang web nhân viên được phép truy cập.' },
        { realLife: 'Quầy lễ tân tập đoàn đón khách & nối máy nội bộ', techConcept: 'Reverse Proxy (Nginx / Envoy)', meaning: 'Đứng phía Server, ẩn IP/cổng backend, định tuyến URL và chặn tấn công từ vòng ngoài.' },
        { realLife: 'Lễ tân phiên dịch tiếng nước ngoài tại quầy', techConcept: 'TLS Termination', meaning: 'Proxy giải mã HTTPS ở cổng 443, rồi truyền HTTP nhẹ nhàng trong mạng nội bộ riêng tư.' },
        { realLife: 'Thư ký nhận trọn tin từ khách nói chậm trước khi chuyển sếp', techConcept: 'Proxy Buffering', meaning: 'Nginx hấp thụ Slow Client để giải phóng worker của Backend cực nhanh.' },
        { realLife: 'Mảnh giấy ghi số điện thoại gốc của khách gọi vào', techConcept: 'Header `X-Forwarded-For` / `X-Real-IP`', meaning: 'Khôi phục IP thật của người dùng cho Backend thay vì IP nội bộ của Proxy.' },
      ],
    },
    sections: [
      {
        heading: '1. So sánh trực diện Forward Proxy vs Reverse Proxy từ gốc',
        paragraphs: [
          'Nhiều lập trình viên mới hay nhầm lẫn hai loại proxy này vì cả hai đều là máy chủ trung gian nhận request rồi chuyển tiếp đi. Cách phân biệt không bao giờ sai là hỏi đúng một câu: **Nó nằm trong mạng của ai và đang che giấu cho bên nào?**',
          'Trong các tập đoàn lớn hoặc khi bạn đi làm văn phòng, một request thực tế thậm chí có thể đi qua **cả hai**: Máy tính nhân viên → **Forward Proxy công ty** (lọc web & ghi log) → Internet → **Reverse Proxy của website đích** (Nginx/Cloudflare) → Máy chủ Backend.',
        ],
        table: {
          headers: ['Tiêu chí', 'Forward Proxy', 'Reverse Proxy'],
          rows: [
            ['Đứng về phía nào?', 'Phía **Client** (mạng LAN công ty, trường học, VPN cá nhân)', 'Phía **Server** (trong Data Center, Cloud VPC hoặc VPS)'],
            ['Che giấu ai?', 'Ẩn IP thật & danh tính của **Client** khỏi các website bên ngoài', 'Ẩn IP thật, số lượng máy & ngôn ngữ lập trình của **Server** khỏi Client'],
            ['Ai là người cấu hình?', 'Client chủ động cài địa chỉ proxy trong OS/Trình duyệt', 'Client hoàn toàn không biết; đội ngũ vận hành Server tự đặt'],
            ['Mục đích chính', 'Chặn web giải trí/độc hại, kiểm duyệt nội bộ, ẩn danh, vượt tường lửa', 'TLS Termination, gom nhiều service chung 1 domain, nén Gzip, Buffering, WAF/Rate Limit'],
            ['Công cụ tiêu biểu', 'Squid, Tinyproxy, Charles Proxy, mitmproxy, VPN Gateway', 'Nginx, HAProxy, Envoy, Caddy, Traefik, Cloudflare'],
          ],
        },
      },
      {
        heading: '2. Ba chế độ xử lý HTTPS tại Reverse Proxy: Termination, Passthrough và Re-encryption',
        paragraphs: [
          'Không phải hệ thống nào cũng dùng một cách giải mã HTTPS giống nhau. Tùy mức độ nhạy cảm dữ liệu và yêu cầu kiểm toán bảo mật (như PCI-DSS của ngân hàng hay HIPAA của y tế), kỹ sư sẽ chọn 1 trong 3 kiến trúc TLS sau:',
        ],
        table: {
          headers: ['Chế độ', 'Luồng mã hóa', 'Ưu điểm', 'Khi nào nên dùng?'],
          rows: [
            ['**TLS Termination (Offloading)**', 'Client ──(HTTPS)──▶ Nginx ──(HTTP)──▶ Backend', 'Quản lý chứng chỉ tại 1 chỗ, tiết kiệm CPU backend, Nginx đọc được URL/Header để định tuyến & lọc WAF', '90% website/API thông thường chạy trong VPC riêng tư đáng tin cậy'],
            ['**TLS Re-encryption (Bridging / mTLS)**', 'Client ──(HTTPS)──▶ Nginx ──(HTTPS nội bộ)──▶ Backend', 'Vừa lọc được HTTP L7 tại Nginx, vừa đảm bảo dữ liệu không bao giờ đi trần trên dây mạng nội bộ', 'Ngân hàng, Ví điện tử, chuẩn **Zero Trust** & **PCI-DSS**'],
            ['**TLS Passthrough**', 'Client ══(Mã hóa xuyên suốt TCP)══▶ Backend', 'Proxy không bao giờ đụng vào khóa riêng tư; mã hóa đầu-cuối tuyệt đối tới tận Backend', 'Dịch vụ bảo mật tối cao không tin cả tầng Proxy (nhưng mất khả năng định tuyến theo URL/Header)'],
          ],
        },
      },
      {
        heading: '3. Vì sao Nginx làm Reverse Proxy lại gánh hàng chục nghìn kết nối mà ít tốn RAM?',
        paragraphs: [
          'Nhiều ứng dụng backend (như Gunicorn/Django, PHP-FPM, hay Tomcat truyền thống) hoạt động theo mô hình **thread/process-per-connection**: mỗi kết nối đang mở chiếm trọn 1 luồng hoặc tiến trình (tốn từ vài MB đến hàng chục MB RAM). Nếu chỉ có 200 worker mà 200 khách hàng dùng mạng 3G yếu đang tải dữ liệu mất 10 giây mỗi người, khách thứ 201 sẽ bị treo cứng dù CPU máy chủ chỉ mới dùng 10%!',
          'Nginx giải quyết triệt để bài toán này (bài toán **C10K**) bằng kiến trúc **asynchronous event-driven (non-blocking I/O dựa trên `epoll` trên Linux / `kqueue` trên BSD)**.',
          'Nginx chỉ chạy đúng số `worker_processes` bằng số nhân CPU; mỗi worker dùng 1 vòng lặp sự kiện duy nhất xử lý đồng thời hàng chục nghìn socket với chi phí chỉ **~2–4 KB RAM/kết nối**. Kết hợp với **Proxy Buffering**, Nginx đứng ra chịu đòn với khách mạng chậm và chỉ giao tiếp chớp nhoáng qua kết nối `keepalive` nội bộ với Backend.',
        ],
        bullets: [
          '**Phục vụ file tĩnh siêu tốc**: Ảnh, CSS, JS được Nginx gửi thẳng từ đĩa/RAM sang card mạng bằng lời gọi hệ thống `sendfile()` (zero-copy), nhanh hơn Node.js/Python gấp nhiều lần.',
          '**Nén Gzip/Brotli tập trung**: Giảm 60–80% kích thước JSON/HTML ngay tại biên mà không cần cài middleware nén tốn CPU trong từng microservice.',
          '**Giới hạn kích thước & tốc độ sớm**: Chặn ngay request gửi file 500 MB trái phép (`client_max_body_size`) hoặc spam (`limit_req_zone`) trước khi chạm vào ứng dụng.',
        ],
      },
      {
        heading: '4. Giải phẫu `X-Forwarded-For` và quy tắc đếm Hop chống IP Spoofing',
        paragraphs: [
          'Khi một request đi qua nhiều lớp trung gian (ví dụ: Khách `14.161.22.9` → Cloudflare `172.68.1.5` → Nginx nội bộ `10.0.0.2` → Express.js), mỗi lớp Reverse Proxy sẽ nối thêm IP mà nó trực tiếp nhận kết nối TCP vào **cuối danh sách** header `X-Forwarded-For`.',
          'Sai lầm kinh điển của lập trình viên mới là lấy phần tử đầu tiên bên trái (`split(",")[0]`). Nếu kẻ tấn công tự chèn sẵn header giả `X-Forwarded-For: 127.0.0.1` từ máy của hắn, chuỗi tới Backend sẽ trông như sau:',
        ],
        code: {
          language: 'text',
          caption: 'Luồng X-Forwarded-For khi kẻ tấn công (203.0.113.55) chèn header giả qua 2 lớp Proxy',
          content: `Kẻ tấn công (IP thật: 203.0.113.55) gửi sẵn header giả:
  X-Forwarded-For: 127.0.0.1

  [1] Qua Cloudflare Edge (thấy TCP thật từ 203.0.113.55 → nối vào cuối):
      X-Forwarded-For: 127.0.0.1, 203.0.113.55

  [2] Qua Nginx nội bộ (thấy TCP thật từ Cloudflare 172.68.1.5 → nối vào cuối):
      X-Forwarded-For: 127.0.0.1, 203.0.113.55, 172.68.1.5
                       ▲          ▲             ▲
                  [Giả mạo!]  [IP THẬT!]   [Cloudflare]

  => Quy tắc chuẩn (2 lớp proxy tin cậy: Cloudflare + Nginx):
     Đọc từ PHẢI SANG TRÁI, bỏ qua 1 hop nội bộ tin cậy cuối → lấy đúng 203.0.113.55!
     Trong Express.js: app.set('trust proxy', 2);  // KHÔNG dùng trust proxy = true!`,
        },
      },
      {
        heading: '5. Cấu hình Nginx Reverse Proxy chuẩn Production (đầy đủ chú thích)',
        paragraphs: [
          'Dưới đây là một cấu hình Nginx thực tế kết hợp TLS 1.3, ẩn phiên bản server (`server_tokens off`), tái sử dụng kết nối `keepalive` tới Backend để tránh cạn cổng, truyền đủ 4 header gốc và thiết lập timeout an toàn:',
        ],
        code: {
          language: 'nginx',
          caption: '/etc/nginx/sites-available/shop.vn.conf',
          content: `upstream node_api {
    server 127.0.0.1:3000;
    keepalive 32;  # Giữ sẵn 32 kết nối TCP mở tới Node.js, tránh tốn handshake!
}

server {
    listen 443 ssl http2;
    server_name shop.vn;
    server_tokens off;               # Ẩn phiên bản Nginx (tránh lộ CVE)
    client_max_body_size 10m;        # Chặn upload quá 10 MB ngay ở cửa ngõ

    # 1. TLS Termination chuẩn bảo mật hiện đại
    ssl_certificate     /etc/letsencrypt/live/shop.vn/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/shop.vn/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;

    # 2. Chuyển tiếp /api/* vào Node.js nội bộ
    location /api/ {
        proxy_pass http://node_api;
        proxy_http_version 1.1;
        proxy_set_header Connection        "";        # Bắt buộc để keepalive hoạt động!
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeout chống treo worker nếu backend bị deadlock
        proxy_connect_timeout 5s;
        proxy_send_timeout    30s;
        proxy_read_timeout    30s;
    }
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Giả mạo IP qua header `X-Forwarded-For` (IP Spoofing)',
        scenario: 'Kẻ tấn công liên tục xoay vòng header giả `X-Forwarded-For: 10.0.0.1`, `10.0.0.2`... trong mỗi request đăng nhập để dò mật khẩu mà không bị Rate Limit khóa.',
        impact: 'Nếu backend lấy phần tử bên trái nhất hoặc đặt `trust proxy = true` (tin vô điều kiện mọi hop), toàn bộ hệ thống Rate Limit, chặn IP theo quốc gia và Audit Log đều bị vô hiệu hóa!',
        mitigation: 'Đặt chính xác số lượng proxy tin cậy (ví dụ `app.set("trust proxy", 1)` nếu chỉ đứng sau 1 Nginx, hoặc khai báo danh sách dải IP CIDR nội bộ), hoặc đọc `X-Real-IP` do Nginx biên ghi đè cứng bằng `$remote_addr`.',
      },
      {
        title: 'Vòng lặp chuyển hướng vô tận (`ERR_TOO_MANY_REDIRECTS`) & rớt WebSocket',
        scenario: 'Nginx giải mã HTTPS ở cổng 443 rồi gọi HTTP nội bộ vào backend. Backend không thấy `X-Forwarded-Proto: https` nên tưởng khách đang vào HTTP thường và trả `301 Redirect` sang `https://shop.vn` mãi mãi. Đồng thời, mặc định Nginx dùng HTTP/1.0 cho `proxy_pass` khiến bắt tay WebSocket thất bại.',
        impact: 'Trình duyệt báo lỗi trắng trang `ERR_TOO_MANY_REDIRECTS`; tính năng chat realtime hoặc thông báo WebSocket luôn trả mã `400 Bad Request`.',
        mitigation: 'Luôn gửi `proxy_set_header X-Forwarded-Proto $scheme;`, bật `proxy_http_version 1.1;`, và trên route WebSocket bổ sung `proxy_set_header Upgrade $http_upgrade;` cùng `proxy_set_header Connection "upgrade";`.',
      },
      {
        title: 'Cạn kiệt cổng tạm (Ephemeral Port Exhaustion) giữa Nginx và Backend',
        scenario: 'Hệ thống đạt 5.000 request/giây nhưng cấu hình Nginx không dùng `keepalive` tới `upstream`. Mỗi request mở 1 kết nối TCP mới rồi đóng ngay lập tức.',
        impact: 'Hàng chục nghìn socket kẹt ở trạng thái `TIME_WAIT` suốt 60 giây làm cạn sạch ~28.000–60.000 cổng tạm của hệ điều hành → Nginx đột ngột bắn hàng loạt lỗi `502 Bad Gateway` (`Cannot assign requested address`)!',
        mitigation: 'Khai báo `keepalive 32;` (hoặc `64`) trong block `upstream`, kết hợp `proxy_http_version 1.1;` và `proxy_set_header Connection "";` để tái sử dụng kết nối TCP nội bộ.',
      },
      {
        title: 'Bị cắt ngang tính năng upload ảnh (`413`) hoặc báo cáo nặng (`504`)',
        scenario: 'Mặc định Nginx giới hạn kích thước body chỉ **1 MB** (`client_max_body_size 1m`) và thời gian chờ đọc backend là **60 giây** (`proxy_read_timeout 60s`). Khách tải lên ảnh chụp CCCD 3 MB hoặc kế toán xuất file Excel mất 70 giây.',
        impact: 'Khách tải ảnh bị từ chối ngay với lỗi `413 Request Entity Too Large`; xuất báo cáo bị cắt ngang trả `504 Gateway Timeout` dù backend vẫn đang chạy ngầm.',
        mitigation: 'Điều chỉnh `client_max_body_size` phù hợp theo từng `location` (ví dụ `10m` riêng cho `/api/upload`), và chuyển các tác vụ xuất báo cáo chậm sang chạy bất đồng bộ bằng Message Queue thay vì tăng timeout vô tội vạ.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách bật HTTPS cho ứng dụng Node.js / Python',
        junior: 'Đọc file `cert.pem` và `key.pem` trực tiếp trong code `https.createServer()` rồi chạy app bằng quyền `root` để mở cổng `443`.',
        senior: 'Chạy ứng dụng dưới quyền user thường và chỉ bind vào `127.0.0.1:3000`; giao toàn bộ cổng `80/443`, TLS Termination, HTTP/2 và tự động gia hạn Let\'s Encrypt cho Nginx hoặc Caddy.',
      },
      {
        topic: 'Xử lý khách hàng mạng 3G yếu (Slow Client) & Upload file lớn',
        junior: 'Để client đổ thẳng từng byte chậm chạp vào app server, giữ nghẽn sạch thread/worker của ứng dụng suốt hàng chục giây.',
        senior: 'Tận dụng **Proxy Buffering** của Nginx để hấp thụ hoàn toàn client chậm, chỉ đẩy vào backend trong vài mili-giây; riêng với đường dẫn SSE / AI Streaming thì chủ động đặt `proxy_buffering off;`.',
      },
      {
        topic: 'Cấu hình lấy IP thật của người dùng trong Express / NestJS',
        junior: 'Bật đại `app.set("trust proxy", true)` hoặc tự cắt `x-forwarded-for.split(",")[0]` cho nhanh.',
        senior: 'Đếm chính xác số lớp proxy nội bộ đáng tin cậy (`trust proxy = 1` hoặc whitelist dải CIDR của Load Balancer/Cloudflare) để chống tuyệt đối trò giả mạo `X-Forwarded-For`.',
      },
      {
        topic: 'Phân loại nhanh khi người dùng báo lỗi `502` vs `504` từ Nginx',
        junior: 'Thấy lỗi 5xx là khởi động lại cả Nginx lẫn máy chủ mà không đọc log.',
        senior: 'Nhìn mã là khoanh vùng ngay: **`502 Bad Gateway`** = Nginx không nối được vào Backend (app crash, sai cổng, hết ephemeral port); **`504 Gateway Timeout`** = nối được nhưng Backend xử lý quá `proxy_read_timeout` (thường do query DB treo).',
      },
    ],
    myths: [
      {
        myth: 'Thêm một lớp Reverse Proxy ở giữa chắc chắn sẽ làm website chậm đi rõ rệt.',
        truth:
          'Độ trễ truyền qua mạng nội bộ loopback/VPC giữa Nginx và Backend chỉ khoảng **0.2–0.5 ms**. Ngược lại, nhờ HTTP/2 multiplexing, giữ kết nối `keepalive`, nén Brotli/Gzip và phục vụ file tĩnh từ RAM, Reverse Proxy thực tế giúp website **nhanh hơn và chịu tải gấp nhiều lần**!',
      },
      {
        myth: 'Reverse Proxy và Load Balancer là hai thiết bị hoàn toàn tách biệt nhau.',
        truth:
          'Mọi HTTP Load Balancer (tầng L7) bản chất đều là một Reverse Proxy có thêm chức năng phân phối request tới nhiều backend server. Nginx chỉ cần khai báo 1 server trong `upstream` là Reverse Proxy, khai báo 5 server là lập tức thành Load Balancer.',
      },
      {
        myth: 'Địa chỉ IP đầu tiên (bên trái nhất) trong header `X-Forwarded-For` luôn là IP thật của người dùng.',
        truth:
          'Hoàn toàn sai! Bất kỳ ai cũng có thể gửi sẵn header `X-Forwarded-For: 8.8.8.8` trước khi chạm tới máy chủ của bạn. Chỉ những IP do **chính các proxy đáng tin cậy của bạn** nối thêm ở phía **bên phải** mới có giá trị xác thực.',
      },
      {
        myth: 'Chỉ cần cấu hình Nginx trỏ vào cổng `3000` là ứng dụng Node.js đã được bảo vệ an toàn.',
        truth:
          'Nếu Node.js vẫn mở trên `0.0.0.0:3000` và Firewall VPS không chặn cổng `3000`, kẻ tấn công chỉ cần gõ thẳng `http://<IP_VPS>:3000` là đi vòng qua (bypass) toàn bộ HTTPS, WAF và Rate Limit của Nginx! Bắt buộc bind `127.0.0.1:3000` và khóa Firewall.',
      },
    ],
    references: [
      { label: 'NGINX Docs — NGINX Reverse Proxy Guide', url: 'https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/' },
      { label: 'MDN Web Docs — X-Forwarded-For Header & Security', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Forwarded-For' },
      { label: 'RFC 7239 — Forwarded HTTP Extension', url: 'https://datatracker.ietf.org/doc/html/rfc7239' },
      { label: 'Express.js Official Docs — Express Behind Proxies', url: 'https://expressjs.com/en/guide/behind-proxies.html' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki / Hệ sinh thái Microservices VN',
      tag: 'Mặt tiền thống nhất',
      title: 'Gom hàng chục dịch vụ viết bằng Go, Java, Node.js, Python dưới 1 tên miền duy nhất',
      story:
        'Khi bạn mở một sàn thương mại điện tử lớn, đường dẫn `/products` có thể do cụm Go xử lý, `/search` chạy Elasticsearch/Java, `/recommendations` chạy Python AI, còn `/chat` chạy WebSocket bằng Erlang/Go. Nhờ lớp Reverse Proxy (Nginx/Envoy) đứng ngoài cùng làm mặt tiền, trình duyệt chỉ phải bắt tay TLS đúng 1 lần duy nhất tới 1 domain, không bao giờ đụng lỗi CORS và không hề biết hạ tầng bên trong phức tạp ra sao.',
      takeaway: 'Reverse Proxy tách rời hoàn toàn cấu trúc URL đẹp bên ngoài khỏi cách chia tách máy chủ và ngôn ngữ lập trình bên trong.',
    },
    {
      app: 'Sự cố bảo mật Fintech & API đăng nhập',
      tag: 'Lỗ hổng IP Spoofing',
      title: 'Vượt qua hệ thống chống dò mật khẩu chỉ bằng 1 dòng header `X-Forwarded-For` giả',
      story:
        'Nhiều hệ thống ví điện tử và cổng API từng gặp sự cố kiểm thử xâm nhập (Pentest) mức nghiêm trọng cao: đội ngũ thiết lập Rate Limit 5 lần sai mật khẩu/phút theo IP, nhưng lại đọc phần tử đầu tiên của `X-Forwarded-For`. Chuyên gia bảo mật chỉ cần viết script mỗi lần thử mật khẩu lại đổi header `X-Forwarded-For: 1.1.1.1`, `1.1.1.2`, `1.1.1.3`... và dễ dàng bắn 10.000 lần thử mà không bao giờ bị chặn!',
      takeaway: 'Không bao giờ tin dữ liệu client tự gửi ở đầu chuỗi `X-Forwarded-For`; luôn cấu hình số hop tin cậy đọc từ phải sang trái.',
    },
    {
      app: 'VNExpress / Báo điện tử giờ cao điểm',
      tag: 'Hấp thụ Slow Client',
      title: 'Sống sót trước hàng trăm nghìn độc giả đọc báo bằng mạng 4G chập chờn',
      story:
        'Mỗi khi có tin nóng (bóng đá Việt Nam, điểm thi đại học), hàng trăm nghìn điện thoại truy cập đồng thời với tốc độ mạng di động rất không ổn định. Lớp Nginx Reverse Proxy ngoài cùng vừa nén Brotli, vừa dùng kiến trúc event-driven `epoll` và Proxy Buffering để giữ toàn bộ kết nối chậm ở vòng ngoài, giữ cho cụm ứng dụng phía sau luôn thông thoáng với số worker rất nhỏ.',
      takeaway: 'Reverse Proxy không chỉ để định tuyến mà còn là "tấm đệm giảm xóc" bảo vệ CPU và RAM của ứng dụng trước mạng Internet hỗn loạn.',
    },
  ],
  lab: {
    summary: 'Thực hành soi dấu vết Reverse Proxy trên các website thật tại Việt Nam và quốc tế bằng `curl.exe` trên Windows PowerShell, tự tay kiểm chứng trò giả mạo `X-Forwarded-For` và chạy thử 1 Nginx Proxy cục bộ bằng Docker.',
    tools: ['Windows PowerShell', 'curl.exe', 'Docker Desktop (tùy chọn)'],
    steps: [
      {
        title: 'Bước 1: Soi lớp Reverse Proxy đứng trước một trang báo lớn tại Việt Nam',
        instruction: 'Dùng `curl.exe -I` (lấy phần Response Header) gọi tới `vnexpress.net` để quan sát header `server` và giao thức HTTP/2 tại cửa ngõ Reverse Proxy.',
        command: 'curl.exe -I https://vnexpress.net',
        expectedOutput: 'HTTP/2 200\nserver: nginx\ncontent-type: text/html; charset=UTF-8\ncache-control: max-age=30',
        tip: 'Chú ý dòng `server: nginx` KHÔNG hiện số phiên bản (ví dụ `nginx/1.24.0`) — đó là nhờ cấu hình bảo mật `server_tokens off;` giúp tránh lộ thông tin lỗ hổng CVE.',
      },
      {
        title: 'Bước 2: Tự tay đóng vai hacker giả mạo `X-Forwarded-For` tới dịch vụ echo',
        instruction: 'Gửi thử một header giả `X-Forwarded-For: 1.2.3.4` tới `httpbin.org/headers` để tận mắt thấy Reverse Proxy nối IP thật của bạn vào CUỐI danh sách như thế nào.',
        command: 'curl.exe -s -H "X-Forwarded-For: 1.2.3.4" https://httpbin.org/headers',
        expectedOutput: '{\n  "headers": {\n    "Host": "httpbin.org",\n    "X-Forwarded-For": "1.2.3.4, <IP_THAT_CUA_BAN>"\n  }\n}',
        tip: 'Nhìn kỹ kết quả: giá trị `1.2.3.4` bạn bịa nằm ở bên TRÁI, còn IP thật của mạng nhà bạn được Reverse Proxy nối vào bên PHẢI. Đây là bằng chứng sống động giải thích vì sao phải đọc từ phải sang trái!',
      },
      {
        title: 'Bước 3: Quan sát TLS Termination (TLS 1.3 + HTTP/2) tại biên Proxy',
        instruction: 'Dùng cờ `-sI --http2` gọi tới `cloudflare.com` để xem Reverse Proxy biên đã tự động đàm phán HTTP/2 và trả kèm các header bảo mật (`strict-transport-security`) trước khi vào ứng dụng.',
        command: 'curl.exe -sI --http2 https://www.cloudflare.com',
        expectedOutput: 'HTTP/2 200\nserver: cloudflare\nstrict-transport-security: max-age=31536000; includeSubDomains\ncontent-type: text/html; charset=utf-8',
      },
      {
        title: 'Bước 4: Dựng nhanh một Nginx Reverse Proxy chạy thử trên máy Windows bằng Docker',
        instruction: 'Nếu máy bạn đã bật Docker Desktop, khởi chạy nhanh Nginx ở cổng `8080` rồi kiểm tra bằng `curl.exe -I http://localhost:8080` (nhấn `Ctrl + C` để dừng khi thử xong).',
        command: 'docker run --rm -p 8080:80 nginx:1.27-alpine',
        expectedOutput: 'start worker processes\nstart worker process 29\n# Mở tab PowerShell thứ 2 gọi: curl.exe -I http://localhost:8080 → HTTP/1.1 200 OK | Server: nginx/1.27.x',
        tip: 'Trong một dự án thực tế, bạn chỉ cần mount file cấu hình `nginx.conf` vào `/etc/nginx/conf.d/default.conf` bằng cờ `-v` là Nginx lập tức làm Reverse Proxy cho Node.js/Python của bạn!',
      },
      {
        title: 'Bước 5: Kiểm tra ứng dụng đang bind `127.0.0.1` hay bị hở `0.0.0.0` trên Windows',
        instruction: 'Dùng lệnh `netstat -ano` kết hợp `Select-String` (chuẩn PowerShell) để kiểm tra xem cổng `8080` đang mở toàn mạng (`0.0.0.0`) hay khóa riêng nội bộ (`127.0.0.1`).',
        command: 'netstat -ano | Select-String ":8080"',
        expectedOutput: '  TCP    0.0.0.0:8080           0.0.0.0:0              LISTENING       12480',
        tip: 'Với Nginx (mặt tiền) thì cần `0.0.0.0:443` để đón Internet, nhưng với Node.js/Java backend phía sau thì luôn phấn đấu chỉ hiện `127.0.0.1:3000` để khóa đường vòng bypass!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong mạng nội bộ VPC thông thường người ta dùng TLS Termination (Nginx → Backend bằng HTTP thuần), nhưng trong hệ thống ngân hàng đạt chuẩn PCI-DSS lại bắt buộc dùng TLS Re-encryption / mTLS?',
      'Nếu quên dòng `proxy_set_header Host $host;` trong Nginx, điều gì sẽ xảy ra khi máy chủ backend phục vụ nhiều tên miền (Virtual Host) hoặc sinh link tuyệt đối?',
      'Tại sao với tính năng chat AI gõ từng chữ (SSE / Streaming) bạn lại phải tắt `proxy_buffering off;` riêng cho đường dẫn đó thay vì để mặc định?',
      'Sự khác biệt giữa lỗi `502 Bad Gateway` và `504 Gateway Timeout` giúp bạn khoanh vùng sự cố nhanh hơn như thế nào?',
    ],
  },
  quiz: [
    {
      id: 'm7-01-q1',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi nhất giữa **Forward Proxy** và **Reverse Proxy** là gì?',
      options: [
        'Forward Proxy chỉ chuyển tiếp gói tin ở tầng L4 TCP theo IP/Port, còn Reverse Proxy chỉ hoạt động tại tầng L7 HTTP theo URL và Header',
        'Forward Proxy chỉ dùng để nén phản hồi và cache tài nguyên tĩnh, còn Reverse Proxy chuyên đảm nhận mã hóa TLS cho backend',
        'Forward Proxy đại diện phía Client để lọc và ẩn danh truy cập; Reverse Proxy đại diện phía Server để bảo vệ máy chủ',
        'Forward Proxy nằm giữa ứng dụng Backend và Database nội bộ, còn Reverse Proxy nằm trong mạng nội bộ của trình duyệt',
      ],
      correctIndex: 2,
      explanation: 'Forward Proxy đại diện cho phía người dùng (client-side), còn Reverse Proxy đại diện và che chắn cho cụm máy chủ (server-side).',
    },
    {
      id: 'm7-01-q2',
      kind: 'single',
      prompt: 'Cơ chế **TLS Termination** tại Reverse Proxy mang lại lợi ích trực tiếp nào sau đây?',
      options: [
        'Quản lý chứng chỉ SSL tập trung tại cửa ngõ và giảm tải CPU mã hóa/giải mã cho các server ứng dụng phía sau',
        'Mã hóa đồng thời cả hai chặng Internet ↔ Proxy và Proxy ↔ Backend bằng mTLS mà không cần cấu hình bổ sung ở backend',
        'Tự động chuyển đổi toàn bộ kết nối HTTP/1.1 của ứng dụng phía sau thành giao thức HTTP/3 QUIC chạy trực tiếp qua UDP',
        'Loại bỏ hoàn toàn nhu cầu gia hạn chứng chỉ SSL định kỳ vì trình duyệt sẽ tin cậy trực tiếp IP của Proxy',
      ],
      correctIndex: 0,
      explanation: 'Reverse Proxy nhận kết nối HTTPS ngoài Internet, giải mã tập trung tại cổng 443 rồi đẩy HTTP nhẹ nhàng vào mạng nội bộ — giúp quản lý chứng chỉ 1 chỗ và tiết kiệm CPU backend.',
    },
    {
      id: 'm7-01-q3',
      kind: 'incident',
      context: 'Một hệ thống đặt Rate Limit 100 request/phút theo IP trong Express.js đứng sau 1 lớp Nginx Reverse Proxy. Sau khi đưa lên production, chỉ cần 1 người dùng gọi quá giới hạn là TOÀN BỘ khách hàng cả nước đều đồng loạt bị chặn `429 Too Many Requests`!',
      prompt: 'Nguyên nhân gốc rễ nào gây ra sự cố nghiêm trọng này?',
      options: [
        'Nginx bật mặc định `keepalive` tới `upstream` khiến nhiều khách hàng dùng chung 1 socket TCP và bị tính dồn vào cùng bucket',
        'Middleware Rate Limit của Express đọc nhầm header `Host` thay vì IP nên chặn toàn bộ lưu lượng của cùng một tên miền',
        'Nginx tự động nén phản hồi bằng Gzip làm mất cookie phiên đăng nhập khiến ứng dụng đếm lặp yêu cầu nhiều lần',
        'Express chưa bật `trust proxy` đúng số hop nên gom mọi khách hàng vào chung 1 IP của Nginx là `127.0.0.1`',
      ],
      correctIndex: 3,
      explanation: 'Vì Nginx tự mở kết nối TCP mới tới Express, `remoteAddress` luôn là IP của Nginx (`127.0.0.1`). Khi chưa bật `app.set("trust proxy", 1)`, toàn bộ khách hàng bị gom chung vào 1 bucket Rate Limit duy nhất!',
    },
    {
      id: 'm7-01-q4',
      kind: 'single',
      prompt: 'Kẻ tấn công gửi request kèm header giả `X-Forwarded-For: 10.0.0.1` đi qua 1 Reverse Proxy Nginx. Chuỗi `X-Forwarded-For` backend nhận được là `10.0.0.1, 113.190.45.8`. Địa chỉ IP thật của kẻ tấn công là địa chỉ nào?',
      options: [
        '`10.0.0.1` — địa chỉ đầu tiên bên trái vì chuẩn HTTP luôn đặt IP nguồn khởi phát ở vị trí đầu chuỗi',
        '`113.190.45.8` — địa chỉ ở cuối danh sách bên phải do Nginx nối thêm từ kết nối TCP thật',
        'Cả hai IP đều hợp lệ vì yêu cầu đã đi qua máy chủ NAT nội bộ `10.0.0.1` trước khi ra cổng mạng',
        'Không xác định được từ `X-Forwarded-For` vì mọi proxy trung gian đều có quyền ghi đè toàn bộ',
      ],
      correctIndex: 1,
      explanation: 'Reverse Proxy luôn nối IP của kết nối TCP thật vào CUỐI danh sách. Đọc phần tử đầu tiên bên trái sẽ lập tức dính bẫy IP Spoofing.',
    },
    {
      id: 'm7-01-q5',
      kind: 'single',
      prompt: 'Vì sao các kỹ sư luôn bind ứng dụng Node.js vào `127.0.0.1:3000` (hoặc khóa cổng `3000` trên Firewall) thay vì mở `0.0.0.0:3000` khi đã đặt Nginx phía trước?',
      options: [
        'Tránh xung đột socket với Nginx vì cả hai tiến trình không thể cùng sử dụng địa chỉ mạng công khai `0.0.0.0`',
        'Bắt buộc để kích hoạt cơ chế tái sử dụng kết nối `keepalive` nội bộ giữa Nginx và tiến trình Node.js',
        'Ngăn kẻ tấn công gọi thẳng vào cổng `3000` để vượt qua HTTPS, WAF và Rate Limit của Nginx',
        'Giúp Node.js tự động kích hoạt chế độ HTTP/2 multiplexing khi nhận lưu lượng từ Reverse Proxy',
      ],
      correctIndex: 2,
      explanation: 'Nếu vẫn hở cổng `3000` ra ngoài Internet, mọi lớp bảo vệ trên Nginx đều vô nghĩa vì kẻ xấu có thể tấn công thẳng vào ứng dụng backend.',
    },
    {
      id: 'm7-01-q6',
      kind: 'incident',
      context: 'Đội ngũ vừa bật HTTPS tại Nginx (TLS Termination) và để Nginx gọi HTTP vào ứng dụng backend. Ngay khi mở `https://shop.vn`, trình duyệt quay vòng vô tận rồi báo lỗi `ERR_TOO_MANY_REDIRECTS`!',
      prompt: 'Thiếu dòng cấu hình nào trong Nginx là nguyên nhân phổ biến nhất gây ra vòng lặp này?',
      options: [
        'Thiếu `proxy_set_header X-Forwarded-Proto $scheme;` khiến backend tưởng là HTTP và liên tục redirect sang HTTPS',
        'Thiếu `proxy_set_header Host $host;` khiến backend không khớp tên miền `shop.vn` và chuyển hướng lặp sang tên miền mặc định',
        'Thiếu `proxy_http_version 1.1;` khiến kết nối bị hạ xuống HTTP/1.0 không hỗ trợ mã chuyển hướng tạm thời `307`/`308`',
        'Thiếu `proxy_buffering off;` khiến header `Strict-Transport-Security` bị cắt mất ở lớp đệm trước khi gửi ra client',
      ],
      correctIndex: 0,
      explanation: 'Do Nginx gọi vào backend bằng `http://`, nếu không báo cho backend biết giao thức gốc ngoài Internet là `https` qua `X-Forwarded-Proto`, middleware ép HTTPS của backend sẽ redirect `301` mãi không dừng!',
    },
  ],
  interview: [
    {
      question: 'Tại sao Nginx xử lý hàng chục nghìn kết nối đồng thời làm Reverse Proxy tốt hơn nhiều so với việc để thẳng một server đa luồng truyền thống đón client?',
      answer:
        'Nginx dùng kiến trúc **asynchronous event-driven (non-blocking I/O với `epoll`/`kqueue`)** cùng số lượng worker cố định bằng số nhân CPU, chỉ tiêu tốn khoảng 2–4 KB RAM mỗi kết nối. Nhờ đó kết hợp với **Proxy Buffering**, Nginx hấp thụ cực tốt các kết nối mạng di động chậm (Slow Client) hoặc tấn công Slowloris mà không làm treo cạn thread/worker của ứng dụng backend.',
    },
    {
      question: 'Sự khác nhau giữa `X-Real-IP`, `X-Forwarded-For` và chuẩn RFC `Forwarded` là gì?',
      answer:
        '`X-Real-IP` chỉ chứa duy nhất 1 địa chỉ IP (thường được proxy biên ghi đè bằng `$remote_addr`). `X-Forwarded-For` là chuỗi nhiều IP phân tách bằng dấu phẩy lưu lại toàn bộ đường đi qua nhiều proxy (Client → CDN → LB → Nginx). Còn `Forwarded` (RFC 7239) là chuẩn chính thức gom cả IP (`for=`), giao thức (`proto=`) và host (`host=`) vào chung 1 header, nhưng thực tế hệ sinh thái vẫn dùng phổ biến nhất bộ `X-Forwarded-*`.',
    },
    {
      question: 'Khi nào bạn chọn TLS Termination, khi nào bắt buộc phải dùng TLS Re-encryption (mTLS) hoặc TLS Passthrough?',
      answer:
        'Chọn **TLS Termination** cho đa số ứng dụng web nằm trong VPC riêng tư để tối ưu CPU và quản lý chứng chỉ tập trung. Chọn **TLS Re-encryption / mTLS** khi yêu cầu bảo mật cao (Zero Trust, PCI-DSS ngân hàng) cần mã hóa cả lưu lượng nội bộ nhưng vẫn muốn Proxy đọc được L7 (WAF, routing). Chọn **TLS Passthrough** khi Proxy hoàn toàn không được phép giữ Private Key hoặc giải mã dữ liệu nhạy cảm của ứng dụng đích.',
    },
  ],
  deliverable: {
    title: 'Thiết kế cấu hình Nginx Reverse Proxy chuẩn Production cho API + WebSocket + chống lộ cổng',
    brief: `Bạn vận hành 1 máy chủ Linux chạy 2 dịch vụ nội bộ:
- Web API Node.js lắng nghe ở \`127.0.0.1:4000\` (phục vụ đường dẫn \`/api/\`)
- Dịch vụ Chat Realtime WebSocket lắng nghe ở \`127.0.0.1:5000\` (phục vụ đường dẫn \`/ws/\`)

Hãy viết đoạn cấu hình \`upstream\` và \`server {}\` của Nginx nhận HTTPS tại cổng \`443\` cho tên miền \`app.example.vn\`, đảm bảo:
1) Bật TLS Termination, ẩn phiên bản Nginx (\`server_tokens off\`) và giới hạn kích thước upload \`10m\`.
2) Tái sử dụng kết nối \`keepalive\` cho \`/api/\` và truyền đủ 4 header gốc (\`Host\`, \`X-Real-IP\`, \`X-Forwarded-For\`, \`X-Forwarded-Proto\`).
3) Cấu hình đúng nâng cấp WebSocket cho \`/ws/\` và thiết lập timeout hợp lý.
4) Nêu 1 quy tắc bảo mật ở lớp ứng dụng / Firewall để chống bypass và chống IP Spoofing.`,
    rubric: [
      '25% Cấu hình đúng `listen 443 ssl http2`, `server_tokens off`, `client_max_body_size 10m` và định tuyến tách biệt `/api/` vs `/ws/`',
      '25% Thiết lập đúng `upstream` có `keepalive` kèm `proxy_http_version 1.1` + `Connection ""` và đủ 4 header gốc (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`)',
      '25% Cấu hình chuẩn WebSocket cho `/ws/` (`Upgrade $http_upgrade`, `Connection "upgrade"`, `proxy_read_timeout` đủ dài) và timeout an toàn cho `/api/`',
      '25% Nêu chính xác biện pháp khóa cổng nội bộ (`127.0.0.1` + Firewall) và cấu hình `trust proxy = 1` để chống IP Spoofing',
    ],
    sampleSolution: `\`\`\`nginx
upstream api_backend {
    server 127.0.0.1:4000;
    keepalive 32;
}

server {
    listen 443 ssl http2;
    server_name app.example.vn;
    server_tokens off;
    client_max_body_size 10m;

    ssl_certificate     /etc/letsencrypt/live/app.example.vn/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.example.vn/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;

    location /api/ {
        proxy_pass http://api_backend;
        proxy_http_version 1.1;
        proxy_set_header Connection        "";
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 5s;
        proxy_read_timeout    30s;
    }

    location /ws/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade           $http_upgrade;
        proxy_set_header Connection        "upgrade";
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout    3600s;
    }
}
\`\`\`

**Quy tắc bảo mật đi kèm:**
- **Chống Bypass:** Cả 2 ứng dụng chỉ bind vào \`127.0.0.1\` và UFW/Security Group chỉ mở cổng \`80/443\` (và SSH có giới hạn), tuyệt đối đóng cổng \`4000/5000\` từ bên ngoài.
- **Chống IP Spoofing:** Trong Node.js/Express đặt chính xác \`app.set('trust proxy', 1)\` (chỉ tin đúng 1 lớp Nginx nội bộ) thay vì \`true\` hay cắt phần tử đầu của \`X-Forwarded-For\`.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao chúng ta không tắt luôn `proxy_buffering` trên toàn bộ Nginx cho đơn giản, mà chỉ tắt riêng cho đường dẫn SSE/Streaming?',
      expectedPoints: 'Nếu tắt `proxy_buffering` toàn cục, mỗi khách hàng mạng 3G/4G chậm sẽ trói chặt một worker của ứng dụng backend suốt nhiều giây cho tới khi khách tải xong gói tin — làm sập throughput toàn hệ thống. Chỉ nên tắt cục bộ trên route SSE/Streaming, còn các API JSON và file tải về phải giữ `proxy_buffering on` để giải phóng backend tức thì.',
    },
    {
      role: 'Security Lead',
      question: 'Hệ thống đi qua chuỗi `Cloudflare → AWS ALB → Nginx → Node.js`. Nếu lập trình viên cấu hình `trust proxy = true` (tin tất cả các hop) thì lỗ hổng nào lập tức xuất hiện?',
      expectedPoints: 'Bật `trust proxy = true` vô điều kiện khiến Express tin cả phần tử đầu tiên do kẻ tấn công tự bịa trong `X-Forwarded-For` — dễ dàng giả IP quản trị hoặc vượt qua hoàn toàn Rate Limit. Phải đặt chính xác số hop tin cậy (ở đây là `3`) hoặc chỉ tin dải IP CIDR nội bộ của lớp proxy liền kề.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Khi khách hàng đồng loạt báo lỗi `502 Bad Gateway` và `504 Gateway Timeout` từ Nginx, bạn phân biệt hai lỗi này và kiểm tra theo thứ tự nào?',
      expectedPoints: '`502 Bad Gateway` nghĩa là Nginx không thể kết nối hoặc nhận phản hồi hợp lệ từ backend (kiểm tra app có crash không, sai cổng/socket không, hay cạn ephemeral port vì thiếu `keepalive`). `504 Gateway Timeout` nghĩa là nối vào backend thành công nhưng backend xử lý lâu hơn `proxy_read_timeout` (kiểm tra query DB treo, deadlock hoặc downstream API chậm).',
    },
  ],
};

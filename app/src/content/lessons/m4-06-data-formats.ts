import type { Lesson } from '../../types';

export const m4_06_data_formats: Lesson = {
  slug: 'm4-06-data-formats',
  module: 4,
  order: 6,
  code: '4.6',
  title: 'Định dạng dữ liệu: JSON, Form, Multipart & Protobuf',
  subtitle: 'Hiểu bản chất Serialization & Content-Type trên đường dây: so sánh JSON, XML, Form URL-Encoded, Multipart (upload file), Protobuf, bẫy số nguyên 64-bit và giải mã tận gốc lỗi font tiếng Việt UTF-8.',
  minutes: 20,
  level: 'beginner',
  practicalGoal: {
    goal: 'Sau bài học này, bạn chọn đúng định dạng dữ liệu và header `Content-Type` cho mọi loại API (từ form đăng nhập, REST JSON, upload ảnh/CCCD đến Microservices tốc độ cao), tránh bẫy Base64 gây tràn RAM và chẩn đoán dứt điểm mọi lỗi font tiếng Việt UTF-8.',
    applications: [
      {
        situation: 'Gửi form có đính kèm ảnh đại diện, ảnh CCCD (eKYC) hoặc file PDF từ trình duyệt lên Backend',
        howYouUseIt: 'Dùng `FormData` kết hợp `multipart/form-data` (và KHÔNG tự set cứng header `Content-Type` để tránh mất `boundary`), thay vì chuyển ảnh sang Base64 làm phình 33% dung lượng và gây tràn bộ nhớ server.',
      },
      {
        situation: 'Khắc phục lỗi hiển thị tiếng Việt thành `Nguyá»…n VÄƒn Phá»Ÿ`, `???` hoặc xuất file CSV ra Excel bị vỡ font',
        howYouUseIt: 'Kiểm tra và đồng bộ chuẩn UTF-8 (`utf8mb4` trong MySQL) xuyên suốt từ Frontend → Header `charset=utf-8` → Backend → Database, và thêm 3 byte UTF-8 BOM (`\\uFEFF`) khi xuất báo cáo CSV cho Excel Windows.',
      },
      {
        situation: 'Tích hợp API ngân hàng / Hóa đơn điện tử Việt Nam (XML) hoặc tối ưu độ trễ Microservices (Protobuf/gRPC)',
        howYouUseIt: 'Biết đọc hiểu và đánh đổi giữa tính dễ đọc của JSON, tính chặt chẽ pháp lý của XML và hiệu năng nhị phân siêu nhỏ (giảm 70–80% kích thước) của Protocol Buffers.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'Mobile Developer', 'QA / Automation Tester'],
  },
  outcomes: [
    'Phân biệt chính xác 5 định dạng truyền dữ liệu cốt lõi trên Web: JSON, XML, `application/x-www-form-urlencoded`, `multipart/form-data` và Protocol Buffers (Protobuf)',
    'Giải thích cơ chế `boundary` của `multipart/form-data`, lý do KHÔNG nên nhồi file lớn vào JSON Base64 (+33% băng thông & tốn RAM) và quy tắc không tự set `Content-Type` khi gửi `FormData`',
    'Chẩn đoán tận gốc lỗi hiển thị tiếng Việt (`Phá»Ÿ BÃ²` Mojibake vs `???` mất dữ liệu), phân biệt `utf8` (3 byte) và `utf8mb4` (4 byte) trong MySQL',
    'Phòng tránh các lỗi sản xuất tinh vi như mất độ chính xác số nguyên 64-bit (> 2⁵³ - 1) trong JSON JavaScript và kiểm tra Magic Bytes chống giả mạo file upload',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt / App', sublabel: 'Đóng gói (Serialize)', x: 130, y: 220 },
    { id: 'wire', kind: 'router', label: 'Đường truyền HTTP', sublabel: 'Byte + Content-Type', x: 420, y: 220 },
    { id: 'server', kind: 'server', label: 'Backend Parser', sublabel: 'Giải mã (Deserialize)', x: 710, y: 120 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'UTF-8 (utf8mb4)', x: 710, y: 340 },
    { id: 'proto', kind: 'server', label: 'Microservice B', sublabel: 'Protobuf / gRPC', x: 870, y: 230 },
  ],
  edges: [
    { from: 'browser', to: 'wire', label: 'Encode Bytes' },
    { from: 'wire', to: 'server', label: 'Header Content-Type' },
    { from: 'server', to: 'db', label: 'Lưu UTF-8 (utf8mb4)' },
    { from: 'server', to: 'proto', label: 'gRPC / Protobuf' },
  ],
  steps: [
    {
      title: 'Bản chất đường truyền: Internet chỉ có dãy bit 0 & 1 — thiếu `Content-Type` là mù hoàn toàn!',
      shortTitle: 'Chuỗi 0 và 1',
      phase: 'problem',
      body: 'Trên dây cáp quang hay sóng Wi-Fi không hề tồn tại "Object JavaScript" hay "tấm ảnh JPG" — mọi dữ liệu đều phải bị nghiền thành một dãy byte thô (**Serialization**). Nếu trình duyệt gửi chuỗi JSON nhưng quên khai báo (hoặc khai sai) header `Content-Type`, Backend không biết gọi bộ giải mã nào và trả ngay lỗi `415 Unsupported Media Type` hoặc nhận `req.body = undefined`!',
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['wire'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'Body: {"name":"An"} (Thiếu Content-Type!)' },
        { from: 'wire', to: 'server', type: 'error', label: 'Parser không hiểu → 415 Unsupported Media Type' },
      ],
      metrics: { 'Header bắt buộc': 'Content-Type', 'Mã lỗi sai loại': '415 Unsupported Media Type' },
    },
    {
      title: 'Form truyền thống (`application/x-www-form-urlencoded`): Gọn nhưng phẳng',
      shortTitle: 'Form URL',
      phase: 'setup',
      body: 'Khi bạn bấm nút gửi một thẻ `<form>` HTML mặc định, trình duyệt ghép từng cặp `key=value` ngăn nhau bởi dấu `&` và mã hóa ký tự tiếng Việt/khoảng trắng thành phần trăm hex `%XX` (ví dụ `dish=Ph%E1%BB%9F+B%C3%B2&qty=2`). Chuẩn này cực gọn cho form đăng nhập hoặc trao đổi OAuth2 Token (`/oauth/token`), nhưng **mọi giá trị đều bị ép thành chuỗi** và rất khó diễn đạt mảng hay object lồng nhau nhiều tầng.',
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['browser', 'wire'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'dish=Ph%E1%BB%9F+B%C3%B2&qty=2' },
        { from: 'wire', to: 'server', type: 'response', label: 'Parse thành { dish: "Phở Bò", qty: "2" }' },
      ],
      metrics: { 'Kiểu dữ liệu': 'Toàn bộ là chuỗi (string)', 'Dùng cho': 'HTML Form, OAuth2' },
    },
    {
      title: 'JSON (`application/json`) — Ngôn ngữ chung của Web & Mobile, nhưng cẩn thận số 64-bit!',
      shortTitle: 'JSON & 2⁵³',
      phase: 'solution',
      body: 'JSON trở thành chuẩn thống trị REST/GraphQL API vì vừa dễ đọc bằng mắt người, vừa giữ rõ kiểu số, boolean, mảng và object lồng nhau ở mọi ngôn ngữ. Tuy nhiên hãy nhớ **1 cái bẫy nổi tiếng**: kiểu `Number` trong JavaScript chỉ chính xác tối đa tới `2⁵³ - 1` (`9007199254740991`). Nếu Backend trả Snowflake ID 64-bit dạng số, `JSON.parse()` trên trình duyệt sẽ **âm thầm làm tròn sai chữ số cuối**! Luôn gửi ID 64-bit dưới dạng chuỗi `"string"`.',
      callouts: [
        { kind: 'key', title: 'Bẫy Snowflake ID trong JSON', text: 'Trong JavaScript, `JSON.parse(\'{"id":7289104829104829183}\').id` biến thành `7289104829104829000`! Luôn bọc ID 64-bit thành chuỗi `"7289104829104829183"`.' },
      ],
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'Content-Type: application/json' },
        { from: 'wire', to: 'server', type: 'request', label: '{"orderId":"7289104829104829183","price":55000}' },
        { from: 'server', to: 'browser', type: 'response', label: '201 Created' },
      ],
      metrics: { 'Độ chính xác JS Number': 'Tối đa 2⁵³ - 1', 'Dùng cho': 'REST / GraphQL API' },
    },
    {
      title: 'XML (`application/xml`) — Chưa hề chết trong Ngân hàng & Hóa đơn điện tử!',
      shortTitle: 'XML Pháp lý',
      phase: 'solution',
      body: 'Nhiều người mới tưởng XML đã tuyệt chủng vì cú pháp thẻ mở/đóng `<price>55000</price>` dài dòng hơn JSON 30–50%. Thực tế tại Việt Nam và quốc tế, XML vẫn là chuẩn bắt buộc trong **Hóa đơn điện tử Tổng cục Thuế (Thông tư 78)** và hệ thống liên ngân hàng (ISO 20022) nhờ có **XSD Schema** kiểm định cấu trúc cực nghiêm ngặt và chuẩn chữ ký số pháp lý **XMLDSig**.',
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['wire', 'server'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'Content-Type: application/xml' },
        { from: 'wire', to: 'server', type: 'event', label: '<Invoice><Total>55000</Total><Signature>...</Signature></Invoice>' },
      ],
      metrics: { 'Ưu điểm': 'XSD Schema + Chữ ký số', 'Nhược điểm': 'Nặng hơn JSON 30–50%' },
    },
    {
      title: 'Sai lầm phổ biến: Nhồi file ảnh/PDF vào JSON bằng Base64 làm phình +33% và tràn RAM!',
      shortTitle: 'Bẫy Base64',
      phase: 'problem',
      body: 'JSON chỉ chứa văn bản nên không truyền trực tiếp byte nhị phân của ảnh/PDF được. Nhiều lập trình viên lười liền đổi tấm ảnh 9 MB sang chuỗi **Base64** rồi nhét vào JSON (`{"avatar": "iVBORw0KGgo..."}`). Hậu quả kép: Base64 biến mỗi 3 byte thành 4 ký tự ASCII nên **dung lượng phình thêm 33%** (9 MB → 12 MB), đồng thời Backend phải nạp trọn 12 MB chuỗi vào RAM cùng lúc để `JSON.parse()` → 100 người gửi cùng lúc là sập Out-Of-Memory!',
      callouts: [
        { kind: 'myth', title: 'Cảnh báo Base64', text: 'Chỉ dùng Base64 cho biểu tượng tí hon vài KB. Ảnh/PDF từ vài trăm KB trở lên hãy dùng `multipart/form-data` hoặc Presigned URL (Bài 4.7)!' },
      ],
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'wire', type: 'error', label: 'JSON Base64: Ảnh 9 MB phình thành 12 MB (+33%)' },
        { from: 'wire', to: 'server', type: 'error', label: 'JSON.parse() ngốn RAM → Out Of Memory!' },
      ],
      metrics: { 'Phình dung lượng': '+33% băng thông', 'Tải RAM Parser': 'Rất cao (không stream)' },
    },
    {
      title: 'Multipart (`multipart/form-data`) — Chia ngăn bằng `boundary` gửi kèm chữ và ảnh gốc!',
      shortTitle: 'Multipart',
      phase: 'solution',
      body: 'Để gửi tên tiếng Việt kèm file ảnh đại diện 5 MB trong cùng 1 request, `multipart/form-data` chia phần thân HTTP thành nhiều "ngăn" cách nhau bằng một chuỗi phân ranh giới ngẫu nhiên (`boundary=----WebKitFormBoundary...`). Ngăn chữ chứa text thuần, còn ngăn ảnh đẩy thẳng **dãy byte nhị phân nguyên bản** (0% phình Base64) cho phép Backend **stream từng mảnh 64 KB** thẳng xuống đĩa mà không ngốn RAM!',
      callouts: [
        { kind: 'good', title: 'Mẹo vàng khi dùng fetch() + FormData', text: 'TUYỆT ĐỐI KHÔNG tự viết `headers: { "Content-Type": "multipart/form-data" }` trong `fetch`! Hãy để trình duyệt tự gắn kèm chuỗi `; boundary=...` chính xác.' },
      ],
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['wire', 'server'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'multipart/form-data; boundary=----abc123' },
        { from: 'wire', to: 'server', type: 'event', label: 'Part 1: name="An" | Part 2: avatar.jpg (raw stream)' },
      ],
      metrics: { 'Phình dung lượng': '≈ 0% (raw binary)', 'Tiêu thụ RAM': 'Thấp (Streaming)' },
    },
    {
      title: 'Protobuf (`application/protobuf`) — Siêu nhỏ, siêu tốc cho giao tiếp Microservices',
      shortTitle: 'Protobuf gRPC',
      phase: 'solution',
      body: 'Khi hai máy chủ nội bộ (ví dụ Order Service viết bằng Go và Fraud Service viết bằng Rust) trao đổi 50.000 gói tin/giây, lặp đi lặp lại tên trường `"customer_name"`, dấu ngoặc kép và dấu phẩy trong JSON trở thành gánh nặng CPU khổng lồ. **Protocol Buffers (Protobuf)** thay tên trường bằng số thứ tự (tag `1`, `2`, `3`) và đóng gói hoàn toàn nhị phân theo hợp đồng `.proto` — giảm **70–80% kích thước** và giải mã nhanh gấp **5–10× JSON**!',
      visibleNodes: ['server', 'proto'],
      highlight: ['server', 'proto'],
      packets: [
        { from: 'server', to: 'proto', type: 'request', label: '0a 09 50 68 e1 bb 9f ... (Nhị phân 18 bytes)' },
        { from: 'proto', to: 'server', type: 'response', label: 'Giải mã siêu tốc theo file .proto' },
      ],
      metrics: { 'Kích thước gói tin': 'Bằng 20–30% JSON', 'Tốc độ parse': 'Nhanh hơn 5–10×' },
    },
    {
      title: 'Giải mã tận gốc lỗi font tiếng Việt (`Phá»Ÿ BÃ²` vs `???`): Đồng bộ UTF-8 toàn tuyến!',
      shortTitle: 'UTF-8 & Font',
      phase: 'solution',
      body: 'Trong bảng mã **UTF-8**, chữ cái tiếng Anh `A` tốn **1 byte**, chữ tiếng Việt `ở` tốn **3 byte** (`E1 BB 9F`), còn Emoji `🍜` tốn **4 byte**. Nếu Client gửi UTF-8 nhưng một khâu đọc nhầm bằng bảng mã Tây Âu `ISO-8859-1` (1 byte/ký tự), 3 byte của chữ `ở` bị xé thành 3 chữ rác `á»Ÿ` (**Mojibake**)! Tệ hơn, nếu ghi vào cột DB chỉ hỗ trợ Latin1 thì dấu biến thành `???` và **mất dữ liệu vĩnh viễn**!',
      callouts: [
        { kind: 'changed', title: 'Cái bẫy lịch sử của MySQL', text: 'Trong MySQL, `utf8` (thực chất là `utf8mb3`) chỉ lưu tối đa 3 byte nên gặp Emoji (`🍜`, `❤️`) sẽ báo lỗi SQL! Luôn cấu hình **`utf8mb4`** (đủ 4 byte).' },
      ],
      visibleNodes: ['browser', 'wire', 'server', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'charset=utf-8: "Phở Bò 🍜"' },
        { from: 'server', to: 'db', type: 'event', label: 'INSERT utf8mb4 → Lưu trọn vẹn tiếng Việt & Emoji!' },
      ],
      metrics: { 'ASCII (A-Z)': '1 byte', 'Tiếng Việt có dấu': '2–3 bytes', 'Emoji 🍜': '4 bytes' },
    },
    {
      title: 'Tổng kết: Chọn đúng định dạng & giữ UTF-8 xuyên suốt 4 tầng hệ thống',
      shortTitle: 'Tổng kết',
      phase: 'recap',
      body: 'Không có một định dạng "tốt nhất cho mọi thứ": dùng **JSON** cho API Web/Mobile, **Form URL-Encoded** cho HTML Form & OAuth2, **Multipart** cho upload ảnh/PDF vừa và nhỏ, **XML** cho Hóa đơn điện tử/Ngân hàng, và **Protobuf** cho Microservices chịu tải cực cao. Và trên mọi tầng từ HTML → HTTP Header → Backend → Database, luôn khóa chặt chuẩn **UTF-8 (`utf8mb4`)**!',
      callouts: [
        { kind: 'good', title: 'Nguyên tắc nhớ nhanh', text: 'Công khai & dễ debug → JSON. Đính kèm file ≤ 20MB → Multipart. Nội bộ tốc độ cao → Protobuf. Mọi chuỗi văn bản → UTF-8 (`utf8mb4`).' },
      ],
      visibleNodes: ['browser', 'wire', 'server', 'db', 'proto'],
      highlight: ['wire', 'server'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'JSON / Multipart (UTF-8)' },
        { from: 'server', to: 'proto', type: 'event', label: 'Protobuf (Nhị phân)' },
        { from: 'server', to: 'db', type: 'response', label: 'utf8mb4' },
      ],
      metrics: { 'Nguyên tắc vàng': 'Đúng định dạng + Đúng Content-Type + UTF-8' },
    },
  ],
  theory: {
    intro:
      'Mọi cấu trúc dữ liệu phức tạp nằm trong RAM (Object, Array, Ảnh, PDF) đều không thể đi thẳng qua dây cáp mạng mà phải trải qua bước **Serialization** (đóng gói thành dãy byte liên tục kèm nhãn `Content-Type`) ở bên gửi và **Deserialization** (dựng lại cấu trúc ban đầu) ở bên nhận. Hiểu sâu 5 định dạng phổ biến và cơ chế bảng mã UTF-8 giúp bạn tránh hàng loạt lỗi hiệu năng, tràn bộ nhớ và vỡ font tiếng Việt.',
    beginnerAnalogy: {
      headline: '5 định dạng dữ liệu giống hệt 5 cách "đóng gói bưu kiện gửi chuyển phát nhanh"!',
      story:
        '- **`x-www-form-urlencoded`**: Giống **tờ bưu thiếp nhỏ** viết nhanh `ten=An&tuoi=20`. Gọn nhẹ, rẻ tiền, nhưng không có không gian cho bảng biểu phức tạp hay ảnh thật.\n- **`JSON`**: Giống **tờ phiếu kê khai hiện đại** có mục lớn, mục con, danh sách mặt hàng rõ ràng — nhân viên ở mọi quốc gia (JS, Python, Go, Java) nhìn vào đều hiểu ngay.\n- **`XML`**: Giống **bộ hồ sơ pháp lý hành chính** mở mục đóng mục chặt chẽ (`<Ten>An</Ten>`), hơi dài dòng nhưng có dấu giáp lai và mẫu kiểm định pháp luật nghiêm ngặt (Hóa đơn điện tử, ngân hàng).\n- **`multipart/form-data`**: Giống **thùng carton có nhiều vách ngăn (`boundary`)**: ngăn 1 đựng tờ đơn ghi tên khách, ngăn 2 đựng nguyên tấm ảnh chụp thật thay vì phải ngồi mô tả tấm ảnh bằng chữ dài ngoằng (Base64)!\n- **`Protobuf`**: Giống **thùng hàng hút chân không nén chặt** chỉ dán mã số ngắn gọn (`#1`, `#2`) — nhét được lượng hàng gấp 4–5 lần trên cùng chiếc xe tải, miễn là hai đầu kho có chung cuốn sổ giải mã (`.proto`).',
      mapping: [
        { realLife: 'Tờ bưu thiếp ghi nhanh `key=value`', techConcept: '`application/x-www-form-urlencoded`', meaning: 'Định dạng mặc định của `<form>` HTML và OAuth2 token.' },
        { realLife: 'Tờ phiếu kê khai đa tầng dễ đọc', techConcept: '`application/json`', meaning: 'Ngôn ngữ chung phổ biến nhất cho REST và GraphQL API.' },
        { realLife: 'Bộ hồ sơ pháp lý có mẫu kiểm định và con dấu', techConcept: '`application/xml` (XSD + XMLDSig)', meaning: 'Bắt buộc trong Hóa đơn điện tử VN, liên ngân hàng ISO 20022.' },
        { realLife: 'Thùng carton có vách ngăn chở cả đơn lẫn ảnh thật', techConcept: '`multipart/form-data; boundary=...`', meaning: 'Truyền kèm chữ và file nhị phân gốc, không bị phình 33% như Base64.' },
        { realLife: 'Thùng hút chân không gắn mã số cho xe tải tốc độ cao', techConcept: 'Protocol Buffers (`Protobuf`)', meaning: 'Định dạng nhị phân siêu nhỏ, siêu nhanh cho Microservices/gRPC.' },
      ],
    },
    sections: [
      {
        heading: '1. Bảng so sánh toàn diện 5 định dạng dữ liệu trên Web & Backend',
        paragraphs: [
          'Tại sao Web không chỉ dùng duy nhất 1 định dạng cho mọi thứ? Bởi vì mỗi bài toán có sự đánh đổi khác nhau giữa **khả năng đọc bằng mắt người (Human-readable)**, **hỗ trợ file nhị phân (Binary)**, **tính chặt chẽ của lược đồ (Schema)** và **tốc độ/băng thông (Performance)**. Dưới đây là bảng đối chiếu chuẩn kỹ sư:',
        ],
        table: {
          headers: ['Định dạng', 'Header `Content-Type`', 'Kiểu truyền', 'Hỗ trợ File nhị phân?', 'Trường hợp sử dụng tối ưu'],
          rows: [
            ['JSON', '`application/json`', 'Văn bản (UTF-8)', 'Không (Base64 làm phình +33%)', 'REST/GraphQL API, giao tiếp Web & Mobile'],
            ['XML', '`application/xml`', 'Văn bản', 'Không (Base64 / MTOM)', 'Hóa đơn điện tử VN (Thông tư 78), SOAP ngân hàng, RSS'],
            ['Form URL-Encoded', '`application/x-www-form-urlencoded`', 'Văn bản phẳng', 'Không', 'HTML `<form>` cơ bản, OAuth2 `/oauth/token`'],
            ['Multipart Form', '`multipart/form-data; boundary=...`', 'Văn bản + Nhị phân', '**Có (nguyên bản, stream được)**', 'Upload ảnh/CCCD/PDF kèm metadata (≤ 20 MB)'],
            ['Protobuf', '`application/protobuf` / `application/grpc`', 'Nhị phân hoàn toàn', '**Có (kiểu `bytes` trực tiếp)**', 'Microservices nội bộ tốc độ cao, gRPC, IoT'],
          ],
        },
      },
      {
        heading: '2. Giải phẫu gói tin `multipart/form-data` & Cơ chế streaming chống tràn RAM',
        paragraphs: [
          'Khi trình duyệt upload một file ảnh kèm các trường văn bản bằng `FormData`, nó sinh ra một chuỗi ngẫu nhiên gọi là **`boundary`** (đảm bảo không trùng với bất kỳ chuỗi nào trong nội dung) rồi kẹp vào header `Content-Type`. Toàn bộ phần thân request được chia thành các ngăn rõ ràng ngăn cách bởi `--<boundary>` và kết thúc bằng `--<boundary>--`.',
          'Ưu điểm kỹ thuật lớn nhất của `multipart/form-data` so với nhét ảnh Base64 vào JSON là **khả năng Streaming**: Backend (dùng `busboy`, `multer` hoặc Go `MultipartReader`) chỉ cần đọc từng khối 64 KB từ socket mạng rồi ghi thẳng ra đĩa tạm hoặc đẩy tiếp sang S3 — bộ nhớ RAM tiêu thụ gần như cố định dù file nặng 20 MB hay 100 MB!',
        ],
        code: {
          language: 'http',
          caption: 'Request HTTP thực tế của multipart/form-data trên đường dây mạng',
          content: `POST /v1/profile HTTP/1.1
Host: api.shop.vn
Content-Type: multipart/form-data; boundary=----Boundary7MA4YWxk

------Boundary7MA4YWxk
Content-Disposition: form-data; name="fullName"

Nguyễn Văn Phở
------Boundary7MA4YWxk
Content-Disposition: form-data; name="avatar"; filename="anh-dai-dien.jpg"
Content-Type: image/jpeg

<... Dãy byte nhị phân nguyên bản của file JPG (FF D8 FF E0...) nằm ngay tại đây ...>
------Boundary7MA4YWxk--`,
        },
      },
      {
        heading: '3. Protocol Buffers (Protobuf) hoạt động thế nào để nhỏ hơn JSON 70–80%?',
        paragraphs: [
          'Trong JSON, nếu bạn trả về danh sách 10.000 đơn hàng, tên trường `"order_id"`, `"customer_name"`, `"total_amount"` bị lặp lại đúng 10.000 lần dưới dạng văn bản tốn hàng trăm KB băng thông và CPU phân tích dấu ngoặc. Với **Protobuf**, cả hai bên dùng chung một file định nghĩa `.proto` gán **số thẻ (Field Tag)** cố định (`1`, `2`, `3`) cho mỗi trường.',
          'Trên đường dây mạng, Protobuf không gửi tên trường văn bản mà chỉ gửi cặp `(Field Tag + Wire Type)` + giá trị nén nhị phân (ví dụ nén số nguyên bằng thuật toán **Varint** — số `55000` chỉ tốn 3 byte thay vì 5 ký tự ASCII `"55000"`). Nhược điểm duy nhất là con người không thể mở DevTools đọc trực tiếp bằng mắt thường nếu không có file `.proto`, nên Protobuf thường tỏa sáng nhất ở giao tiếp **Server-to-Server (gRPC)** thay vì Public Web API.',
        ],
        code: {
          language: 'protobuf',
          caption: 'So sánh cùng 1 bản ghi giữa JSON (67 bytes) và Protobuf (~21 bytes)',
          content: `// Hợp đồng schema chia sẻ giữa Go Service và Node/Rust Service (order.proto)
syntax = "proto3";

message OrderEvent {
  int64  order_id = 1; // Tag 1: số 64-bit thật, KHÔNG sợ lỗi 2^53 như JS JSON!
  string dish     = 2; // Tag 2: chuỗi UTF-8 kèm độ dài phía trước
  int32  price    = 3; // Tag 3: nén Varint siêu gọn
  bool   spicy    = 4; // Tag 4: chỉ tốn đúng 2 byte (tag + 0/1)
}

// JSON (~67 bytes): {"order_id":"7289104829104829183","dish":"Phở Bò","price":55000,"spicy":true}
// Protobuf (~24 bytes): 08 df 9f ... 12 09 50 68 e1 bb 9f 20 42 c3 b2 18 d8 ad 03 20 01`,
        },
      },
      {
        heading: '4. Bản chất Unicode & UTF-8: Chẩn đoán tận gốc lỗi font tiếng Việt & MySQL `utf8mb4`',
        paragraphs: [
          'Nhiều người nhầm lẫn giữa **Unicode** và **UTF-8**. Hãy phân biệt rạch ròi: **Unicode** là cuốn "từ điển toàn cầu" gán cho mỗi ký tự trên Trái Đất một mã số duy nhất gọi là Code Point (ví dụ `A` là `U+0041`, chữ `ở` là `U+1EDF`, tô phở `🍜` là `U+1F35C`). Còn **UTF-8** là **cách mã hóa độ dài biến thiên (Variable-length encoding)** biến mã số đó thành 1 đến 4 byte để truyền qua mạng và lưu lên đĩa.',
          'Nhờ thiết kế thông minh này, UTF-8 tương thích ngược 100% với bảng mã ASCII cổ điển (mọi chữ cái tiếng Anh vẫn chỉ tốn đúng 1 byte) trong khi vẫn biểu diễn trọn vẹn tiếng Việt có dấu và mọi biểu tượng Emoji hiện đại:',
        ],
        table: {
          headers: ['Ví dụ ký tự', 'Mã Unicode', 'Số byte UTF-8', 'Chuỗi Hex trên đường dây', 'Lưu ý thực chiến'],
          rows: [
            ['`A`, `0`, `{` (ASCII)', '`U+0041`', '**1 byte**', '`41`', 'Tương thích ngược hoàn toàn với ASCII cổ điển'],
            ['`à`, `é`, `ò` (Latin mở rộng)', '`U+00F2`', '**2 bytes**', '`C3 B2`', 'Đọc nhầm bằng Latin-1 biến thành `Ã²`'],
            ['`ở`, `ữ`, `ậ` (Tiếng Việt phức)', '`U+1EDF`', '**3 bytes**', '`E1 BB 9F`', 'Đọc nhầm bằng Windows-1252 biến thành `á»Ÿ` (Mojibake)'],
            ['`🍜`, `🇻🇳`, `❤️` (Emoji)', '`U+1F35C`', '**4 bytes**', '`F0 9F 8D 9C`', 'Bắt buộc dùng **`utf8mb4`** trong MySQL (`utf8` cũ bị lỗi!)'],
          ],
        },
        bullets: [
          '**Phân biệt 2 kiểu lỗi font khi debug**: Nếu thấy chữ biến thành ký tự Tây Âu loằng ngoằng (`Nguyá»…n VÄƒn Phá»Ÿ` — Mojibake), dữ liệu gốc thường vẫn còn nguyên byte UTF-8 nhưng đang bị đọc nhầm bằng bảng mã `ISO-8859-1`/`Windows-1252` ở khâu hiển thị hoặc kết nối DB. Còn nếu thấy toàn dấu hỏi chấm (`Nguy?n V?n Ph?`) hoặc ký tự thay thế (`U+FFFD`), dữ liệu đã bị cắt mất dấu vĩnh viễn lúc ghi vào cột DB sai charset!',
          '**Quy tắc UTF-8 toàn tuyến (4 điểm kiểm tra)**: (1) Thẻ `<meta charset="UTF-8">` trong HTML; (2) Header HTTP `Content-Type: ...; charset=utf-8`; (3) Chuỗi kết nối DB (`charset=utf8mb4`); và (4) Cấu hình bảng/cột Database là `CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Nhồi file ảnh/PDF vào JSON dưới dạng Base64 (`"avatar": "data:image/png;base64,..."`)',
        scenario: 'Lập trình viên ngại cấu hình `multipart/form-data` nên đọc file ảnh 9 MB bằng `FileReader.readAsDataURL()` thành chuỗi Base64 rồi gửi trong body JSON.',
        impact: 'Base64 mã hóa mỗi 3 byte thành 4 ký tự ASCII khiến **dung lượng phình thêm 33%** (9 MB → 12 MB). Tệ hơn, Backend buộc phải đọc trọn 12 MB chuỗi vào RAM cùng lúc để chạy `JSON.parse()` thay vì streaming — dễ gây lỗi tràn bộ nhớ (OOM Crash) khi nhiều người upload đồng thời.',
        mitigation: 'Chỉ dùng Base64 cho icon cực nhỏ (vài KB). Với ảnh/PDF vừa (≤ 20 MB), dùng `multipart/form-data` kết hợp streaming parser (`busboy`/`multer`); với file lớn hơn (video, backup), dùng **Presigned URL** (Bài 4.7).',
      },
      {
        title: 'Mất độ chính xác số nguyên lớn (> 2⁵³ - 1) trong JSON trên trình duyệt JavaScript!',
        scenario: 'Backend viết bằng Java/Go/Postgres trả về Snowflake ID 64-bit dạng số trần trong JSON: `{ "orderId": 7289104829104829183 }`.',
        impact: 'Kiểu `Number` trong JavaScript tuân theo dấu phẩy động 64-bit IEEE 754 (chính xác tối đa tới `Number.MAX_SAFE_INTEGER = 9007199254740991`). Khi trình duyệt chạy `JSON.parse()`, ID bị **làm tròn âm thầm thành `7289104829104829000`** → bấm xem hoặc hủy đơn hàng bị trỏ nhầm sang đơn không tồn tại hoặc đơn người khác!',
        mitigation: 'Luôn serialize mọi ID 64-bit (Snowflake ID, Twitter ID) và số tiền thập phân chính xác (`BigDecimal`) thành **chuỗi (`"7289104829104829183"`)** trong JSON API!',
      },
      {
        title: 'Lỗi "Multipart: Boundary not found" do tự tay gán `Content-Type` trong `fetch()`',
        scenario: 'Frontend tạo `const fd = new FormData()`, gắn file vào rồi gọi `fetch(url, { method: "POST", headers: { "Content-Type": "multipart/form-data" }, body: fd })`.',
        impact: 'Header tự viết bị thiếu mất tham số `; boundary=----WebKitFormBoundary...` khớp với body nên Backend không thể cắt được các ngăn dữ liệu và ném lỗi `400 Bad Request`.',
        mitigation: 'Khi gửi `FormData` bằng `fetch` hoặc `axios`, **TUYỆT ĐỐI KHÔNG tự set header `Content-Type`** — trình duyệt sẽ tự động sinh chuỗi `boundary` và điền đầy đủ header hoàn chỉnh!',
      },
      {
        title: 'Xuất file CSV tiếng Việt UTF-8 nhưng khách mở bằng Microsoft Excel Windows bị vỡ font!',
        scenario: 'Backend xuất báo cáo doanh thu định dạng `.csv` với UTF-8 chuẩn và header `Content-Type: text/csv; charset=utf-8`. Khách tải về bấm đúp mở bằng Excel trên Windows thấy toàn `Nguyá»…n VÄƒn An`.',
        impact: 'Microsoft Excel trên Windows mặc định đoán file CSV không có BOM là bảng mã cục bộ `Windows-1252`, gây lỗi Mojibake khiến khách hàng không đọc được báo cáo.',
        mitigation: 'Chèn thêm 3 byte **UTF-8 BOM (`0xEF 0xBB 0xBF` hay `\\uFEFF`)** ở ngay đầu luồng file CSV khi xuất báo cáo cho người dùng Excel trên Windows.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết lập header khi gửi `FormData` upload file bằng `fetch()`',
        junior: 'Tự tay khai báo `headers: { "Content-Type": "multipart/form-data" }` khiến mất chuỗi `boundary`, ngồi debug hàng giờ vì server báo `req.file is undefined`.',
        senior: 'Bỏ trống hoàn toàn header `Content-Type` khi body là `FormData` để trình duyệt tự động đính kèm `multipart/form-data; boundary=...` chính xác từng ký tự.',
      },
      {
        topic: 'Kiểm định an toàn file người dùng tải lên qua `multipart/form-data`',
        junior: 'Chỉ kiểm tra đuôi file `.jpg` / `.png` và header `file.mimetype === "image/jpeg"` do trình duyệt gửi lên.',
        senior: 'Không tin tên file hay header client! Đọc **Magic Bytes** ở những byte đầu tiên của file (`FF D8 FF` cho JPEG, `89 50 4E 47` cho PNG), giới hạn kích thước chặt, đổi tên file sang UUID ngẫu nhiên và lưu ở Object Storage không có quyền chạy script.',
      },
      {
        topic: 'Thiết kế kiểu dữ liệu ID và tiền tệ trong JSON Response',
        junior: 'Trả ID 64-bit và tiền tệ USD kiểu `float` (`19.99`, `0.1 + 0.2 = 0.30000000000000004`) dẫn đến sai lệch ID và lệch xu khi tính tổng hóa đơn.',
        senior: 'Trả ID 64-bit dưới dạng `string` (`"7289104829104829183"`), lưu và truyền tiền tệ theo **đơn vị nhỏ nhất dạng số nguyên** (đồng VND hoặc cent USD: `1999`) hoặc chuỗi `Decimal` chính xác.',
      },
      {
        topic: 'Chọn định dạng cho giao tiếp nội bộ giữa các Microservices tốc độ cao',
        junior: 'Mặc định dùng JSON qua HTTP/1.1 cho cả những luồng nội bộ 50.000 request/giây khiến CPU tốn 40% chỉ để `JSON.parse`/`JSON.stringify` và dễ vỡ hợp đồng giữa các team khác ngôn ngữ.',
        senior: 'Dùng **JSON** ở lớp biên (Public/Web API) cho dễ debug, và dùng **Protobuf + gRPC** ở lớp nội bộ (Internal Service-to-Service) để giảm 75% băng thông, tăng tốc 5–10× và ép kiểu chặt bằng file `.proto`.',
      },
    ],
    myths: [
      {
        myth: 'XML đã hoàn toàn lỗi thời và không bao giờ còn xuất hiện trong công việc lập trình hiện đại.',
        truth:
          'Sai! Tại Việt Nam và toàn cầu, XML vẫn là định dạng pháp lý bắt buộc trong **Hóa đơn điện tử Tổng cục Thuế (Thông tư 78)**, hệ thống liên ngân hàng quốc tế (**ISO 20022**), vé máy bay và chứng thư chữ ký số (**XMLDSig / XAdES**).',
      },
      {
        myth: 'Trong JavaScript, `"Phở 🍜".length` chính là số byte truyền đi qua mạng.',
        truth:
          'Sai! Thuộc tính `.length` của JavaScript đếm số đơn vị mã **UTF-16** (`"Phở 🍜".length === 6`), trong khi số byte **UTF-8** thực tế truyền qua mạng là **10 byte** (`P`=1, `h`=1, `ở`=3, dấu cách=1, `🍜`=4). Luôn dùng `Buffer.byteLength(str, "utf8")` hoặc `new TextEncoder().encode(str).length` để đo đúng kích thước byte!',
      },
      {
        myth: 'Cấu hình bảng mã `utf8` trong MySQL là đã hỗ trợ đầy đủ 100% chuẩn UTF-8 và Emoji.',
        truth:
          'Đây là cái bẫy nổi tiếng nhất của MySQL! Kiểu `utf8` (bí danh `utf8mb3`) chỉ chứa tối đa **3 byte/ký tự**, sẽ báo lỗi ngay khi khách hàng gửi đánh giá có Emoji (`🍜`, `😍`). Bắt buộc phải chọn **`utf8mb4`** để hỗ trợ đầy đủ 4 byte UTF-8.',
      },
      {
        myth: 'Protobuf luôn tốt hơn JSON nên mọi website đều nên bỏ JSON chuyển hết sang Protobuf.',
        truth:
          'Không! Protobuf là nhị phân nên không thể đọc trực tiếp trong Network tab DevTools hay gõ thử bằng `curl.exe`, đòi hỏi đồng bộ file `.proto` và sinh code ở cả Client lẫn Server. Với Public Web API thông thường (JSON + nén Gzip/Brotli), JSON vẫn vượt trội về tốc độ phát triển và khả năng gỡ lỗi.',
      },
    ],
    references: [
      { label: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format', url: 'https://datatracker.ietf.org/doc/html/rfc8259' },
      { label: 'RFC 7578 — Returning Values from Forms: multipart/form-data', url: 'https://datatracker.ietf.org/doc/html/rfc7578' },
      { label: 'Google Protocol Buffers — Official Encoding & Wire Format Guide', url: 'https://protobuf.dev/programming-guides/encoding/' },
      { label: 'Joel Spolsky — The Absolute Minimum Every Software Developer Must Know About Unicode', url: 'https://www.joelonsoftware.com/2003/10/08/the-absolute-minimum-every-software-developer-absolutely-positively-must-know-about-unicode-and-character-sets-no-excuses/' },
    ],
  },
  realWorld: [
    {
      app: 'Hóa đơn điện tử Tổng cục Thuế Việt Nam (Thông tư 78) & Ngân hàng',
      tag: 'XML vs JSON thực chiến',
      title: 'Tại sao hóa đơn điện tử tải về từ Thế Giới Di Động hay Grab luôn là file `.xml`?',
      story:
        'Khi doanh nghiệp nhận hóa đơn điện tử tại Việt Nam, bản PDF chỉ dùng để đọc bằng mắt còn file mang giá trị pháp lý duy nhất là `.xml` tuân theo chuẩn dữ liệu của Tổng cục Thuế. Lý do là XML hỗ trợ chuẩn hóa kiểm định cấu trúc cực nghiêm ngặt (XSD Schema) và chuẩn chữ ký số pháp lý **XMLDSig** đóng dấu điện tử ngay bên trong tài liệu. Trong khi đó, ứng dụng bán hàng vẫn dùng JSON để giao tiếp nhanh gọn với Mobile/Web rồi mới sinh XML ở bước xuất hóa đơn.',
      takeaway: 'Kỹ sư thực chiến không bài trừ XML hay tôn sùng mù quáng JSON — hãy chọn đúng công cụ cho đúng miền nghiệp vụ.',
    },
    {
      app: 'Twitter / X & Hệ thống Snowflake ID 64-bit',
      tag: 'Bài học kinh điển về JSON Number',
      title: 'Tại sao API Twitter phải trả song song cả `id` lẫn `id_str` trong JSON?',
      story:
        'Khi Twitter chuyển sang hệ thống sinh mã bài đăng phân tán **Snowflake ID 64-bit** (các con số vượt quá 2⁵³ - 1), hàng loạt ứng dụng Web viết bằng JavaScript đột ngột bị hỏng chức năng trả lời và xóa bài viết vì `JSON.parse()` tự động làm tròn các chữ số cuối của `id`! Twitter buộc phải bổ sung trường `"id_str": "1849201948291048291"` dạng chuỗi cho toàn bộ API và khuyến cáo lập trình viên Web luôn dùng `id_str`.',
      takeaway: 'Mọi ID 64-bit (Snowflake, BigInt) khi đi qua JSON tới trình duyệt JavaScript đều nên truyền dưới dạng `string`.',
    },
    {
      app: 'Grab & Shopee Microservices (Go / Java / Rust)',
      tag: 'Hiệu năng Protobuf nội bộ',
      title: 'Cắt giảm 70% băng thông nội bộ khi chuyển từ REST JSON sang gRPC Protobuf',
      story:
        'Ở tầng giao tiếp giữa app điện thoại với API Gateway, Shopee và Grab vẫn sử dụng rộng rãi JSON/HTTP để dễ phát triển và tương thích đa nền tảng. Nhưng ở lớp lõi phía sau — nơi hàng trăm Microservices (tính cước, tìm tài xế gần nhất, chống gian lận) gọi nhau hàng trăm nghìn lần mỗi giây — việc chuyển sang **Protobuf trên gRPC** giúp giảm 70% dung lượng truyền dẫn, giảm mạnh chi phí CPU parse chuỗi và chặn lỗi lệch kiểu dữ liệu ngay lúc biên dịch nhờ hợp đồng `.proto`.',
      takeaway: 'Mô hình phổ biến nhất ở các công ty lớn là "Ngoài JSON, Trong Protobuf" (JSON at the edge, Protobuf internally).',
    },
  ],
  lab: {
    summary: 'Kiểm chứng trực tiếp trên Windows PowerShell: đo chính xác số byte UTF-8 của tiếng Việt & Emoji, thử bẫy làm tròn số 64-bit trong JSON, đo độ phình Base64 (+33%) và soi trực tiếp gói tin `multipart/form-data` thật qua `curl.exe -v`.',
    tools: ['Windows PowerShell', 'Node.js', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Đo sự khác biệt giữa `.length` và số byte UTF-8 thật của tiếng Việt & Emoji',
        instruction: 'Chạy lệnh Node.js sau trên Windows PowerShell để xem từng ký tự tốn bao nhiêu byte UTF-8 và mã Hex thật truyền trên dây mạng.',
        command: 'node -e "for (const s of [\'A\', \'ở\', \'Phở Bò\', \'🍜\']) console.log(s, \'| .length:\', s.length, \'| utf8 bytes:\', Buffer.byteLength(s, \'utf8\'), \'| hex:\', Buffer.from(s, \'utf8\').toString(\'hex\'))"',
        expectedOutput: 'A | .length: 1 | utf8 bytes: 1 | hex: 41\nở | .length: 1 | utf8 bytes: 3 | hex: e1bb9f\nPhở Bò | .length: 6 | utf8 bytes: 9 | hex: 5068e1bb9f2042c3b2\n🍜 | .length: 2 | utf8 bytes: 4 | hex: f09f8d9c',
        tip: 'Chú ý Emoji `🍜` có `.length` là 2 (do cặp surrogate UTF-16) nhưng tốn đúng **4 byte** UTF-8 — đó là lý do MySQL `utf8` (3 byte) bị lỗi!',
      },
      {
        title: 'Bước 2: Tự tay kiểm chứng bẫy mất độ chính xác ID 64-bit và độ phình Base64 +33%',
        instruction: 'Chạy lệnh Node.js sau để tận mắt thấy `JSON.parse()` làm hỏng Snowflake ID 64-bit và Base64 làm tăng dung lượng ra sao.',
        command: 'node -e "console.log(\'ID 64-bit bi lam tron:\', JSON.parse(\'{\\"id\\":7289104829104829183}\').id); const raw=Buffer.alloc(900000); const b64=raw.toString(\'base64\'); console.log(\'Raw bytes:\', raw.length, \'-> Base64 bytes:\', b64.length, \'(+\' + Math.round((b64.length/raw.length - 1)*100) + \'%)\')"',
        expectedOutput: 'ID 64-bit bi lam tron: 7289104829104829000\nRaw bytes: 900000 -> Base64 bytes: 1200000 (+33%)',
        tip: 'Nhìn 3 chữ số cuối `183` bị biến thành `000`! Hãy luôn trả Snowflake ID dưới dạng chuỗi trong JSON.',
      },
      {
        title: 'Bước 3: Soi trực tiếp cấu trúc gói tin `multipart/form-data` bằng `curl.exe -v -F`',
        instruction: 'Gửi thử một request `multipart/form-data` tới `https://httpbin.org/post` và quan sát header `Content-Type` cùng chuỗi `boundary` tự động sinh ra.',
        command: 'curl.exe -v -F "dish=Pho Bo" -F "note=Khong hanh" https://httpbin.org/post',
        expectedOutput: '> POST /post HTTP/1.1\n> Content-Type: multipart/form-data; boundary=------------------------8f2a9c...\n...\n"form": { "dish": "Pho Bo", "note": "Khong hanh" }',
        tip: 'Ghi nhớ sự khác biệt: cờ `-F` của `curl.exe` tạo `multipart/form-data`, còn cờ `-d` mặc định tạo `application/x-www-form-urlencoded`!',
      },
      {
        title: 'Bước 4: So sánh với gói tin `application/x-www-form-urlencoded` bằng `curl.exe -v -d`',
        instruction: 'Gửi cùng 2 trường trên bằng cờ `-d` và xem sự thay đổi của header `Content-Type` cùng phần thân body.',
        command: 'curl.exe -v -d "dish=Pho+Bo&note=Khong+hanh" https://httpbin.org/post',
        expectedOutput: '> POST /post HTTP/1.1\n> Content-Type: application/x-www-form-urlencoded\n> Content-Length: 27\n...\n"form": { "dish": "Pho Bo", "note": "Khong hanh" }',
        tip: 'Thử đối chiếu kích thước body: với form nhỏ chỉ có text, `x-www-form-urlencoded` gọn nhẹ hơn hẳn so với các vách ngăn `boundary` của `multipart/form-data`.',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng `fetch()` kèm `new FormData()` trên trình duyệt, việc tự tay viết `headers: { "Content-Type": "multipart/form-data" }` lại làm server báo lỗi không tìm thấy file?',
      'Nếu khách hàng báo tên bị biến thành `Nguyá»…n VÄƒn An` so với bị biến thành `Nguy?n V?n An`, trường hợp nào còn khả năng khôi phục dữ liệu gốc và tại sao?',
      'Vì sao lưu chuỗi `"Phở 🍜"` vào bảng MySQL dùng charset `utf8` (`utf8mb3`) lại gây lỗi SQL ngay lập tức?',
      'Khi nào bạn nên ưu tiên `JSON` thay vì `Protobuf`, và ngược lại khi nào `Protobuf` vượt trội rõ rệt?',
    ],
  },
  quiz: [
    {
      id: 'm4-06-q1',
      kind: 'single',
      prompt: 'Nhược điểm lớn nhất khi nhồi một file ảnh 15 MB vào body JSON dưới dạng chuỗi Base64 là gì?',
      options: [
        'Chuẩn JSON RFC 8259 chỉ cho phép mỗi giá trị chuỗi dài tối đa 64 KB nên dữ liệu ảnh sẽ bị cắt cụt',
        'Dung lượng phình ~33% và Backend phải nạp toàn bộ chuỗi JSON vào RAM để parse thay vì stream',
        'Thuật toán Base64 nén mất dữ liệu làm ảnh 15 MB bị mờ và mất màu',
        'Giao thức HTTPS và các reverse proxy mặc định chặn mọi gói tin JSON có chứa chuỗi mã hóa Base64',
      ],
      correctIndex: 1,
      explanation: 'Base64 mã hóa mỗi 3 byte thành 4 ký tự ASCII (+33% dung lượng) và buộc bộ parse JSON cấp phát bộ nhớ lớn đột ngột trong RAM, dễ gây OOM Crash khi nhiều người upload cùng lúc.',
    },
    {
      id: 'm4-06-q2',
      kind: 'single',
      prompt: 'Trong header `Content-Type: multipart/form-data; boundary=----WebKit123`, tham số `boundary` đóng vai trò gì?',
      options: [
        'Là khóa mã hóa đối xứng tạm thời dùng để bảo vệ tệp nhị phân đính kèm khỏi bị nghe lén trên mạng',
        'Là chuỗi phân ranh giới giúp Backend cắt phần thân HTTP thành từng trường chữ và file riêng',
        'Là giới hạn dung lượng tối đa tính bằng MB để Nginx chặn file quá cỡ',
        'Là mã băm kiểm tra toàn vẹn dữ liệu tương đương `ETag` giúp xác minh file không bị rớt byte nào',
      ],
      correctIndex: 1,
      explanation: 'Mỗi phần (part) trong thân gói tin `multipart/form-data` được phân tách bởi chuỗi `--<boundary>`, giúp server đọc đúng ranh giới giữa text và byte ảnh nhị phân gốc.',
    },
    {
      id: 'm4-06-q3',
      kind: 'incident',
      context: 'Khách hàng phản ánh tên hiển thị trên website sau khi lưu vào hệ thống bị biến từ `"Nguyễn Thị Hằng"` thành `"Nguyá»…n Thá»‹ Háº±ng"` (hiện tượng Mojibake).',
      prompt: 'Nguyên nhân chính xác gây ra sự cố lỗi font này là gì?',
      options: [
        'Bộ gõ tiếng Việt của người dùng xuất ra bảng mã VNI thay vì Unicode tổ hợp chuẩn quốc tế',
        'Byte UTF-8 tiếng Việt bị giải mã nhầm bằng bảng mã 1-byte như ISO-8859-1/Windows-1252',
        'Kết nối mạng bị rớt các byte cuối gói TCP làm chữ tiếng Việt mất dấu',
        'Cơ sở dữ liệu MySQL đang bật `utf8mb4` nhưng API thiếu header `Accept-Encoding: gzip, br`',
      ],
      correctIndex: 1,
      explanation: 'Khi các byte UTF-8 của chữ tiếng Việt (ví dụ `ễ` = `E1 BB 85`) bị đọc sai theo bảng mã 1-byte Latin-1/Windows-1252, mỗi byte đơn lẻ biến thành 1 ký tự Tây Âu lạ tạo ra chuỗi Mojibake.',
    },
    {
      id: 'm4-06-q4',
      kind: 'incident',
      context: 'Một lập trình viên Frontend xây tính năng upload ảnh CCCD bằng `new FormData()` và `fetch()`. Anh ta cẩn thận thêm dòng `headers: { "Content-Type": "multipart/form-data" }`. Ngay khi bấm gửi, Backend trả lỗi `400 Bad Request: Multipart: Boundary not found`!',
      prompt: 'Cách sửa lỗi ĐÚNG chuẩn nhất là gì?',
      options: [
        'Chuyển `Content-Type` sang `application/x-www-form-urlencoded` để trình duyệt tự nối các trường file',
        'Xóa dòng tự set `Content-Type` để trình duyệt tự điền kèm chuỗi `boundary` khớp phần body',
        'Tự thêm chuỗi `boundary=12345` vào header mà không sửa thân `FormData`',
        'Chuyển ảnh CCCD sang chuỗi Base64 rồi gửi kèm `FormData` với header `Content-Type: application/json`',
      ],
      correctIndex: 1,
      explanation: 'Khi truyền `FormData` vào `fetch()`, trình duyệt tự sinh chuỗi `boundary` cho phần body. Nếu bạn tự ghi đè `Content-Type: multipart/form-data` mà thiếu chuỗi `boundary` đó, server sẽ không thể tách các ngăn dữ liệu.',
    },
    {
      id: 'm4-06-q5',
      kind: 'single',
      prompt: 'Vì sao các hệ thống quy mô lớn (như Twitter/X, sàn TMĐT) thường trả về ID 64-bit (`7289104829104829183`) dưới dạng **chuỗi (`string`)** trong JSON thay vì số (`number`)?',
      options: [
        'Vì đặc tả JSON RFC 8259 chỉ hỗ trợ kiểu số nguyên 32-bit và cấm truyền số nguyên 64-bit trong body',
        'Vì `Number` trong JS chỉ chính xác tối đa `2⁵³ - 1`, số lớn hơn sẽ bị làm tròn sai',
        'Vì chuỗi luôn tốn ít byte truyền qua mạng hơn số nguyên khi nén Gzip',
        'Vì các hệ quản trị cơ sở dữ liệu quan hệ như PostgreSQL và MySQL không hỗ trợ lưu khóa chính 64-bit',
      ],
      correctIndex: 1,
      explanation: 'Số nguyên vượt quá `Number.MAX_SAFE_INTEGER` (`2⁵³ - 1`) khi đi qua `JSON.parse()` trên JavaScript sẽ bị làm tròn âm thầm, làm hỏng hoàn toàn mã định danh của đơn hàng/bài viết.',
    },
    {
      id: 'm4-06-q6',
      kind: 'single',
      prompt: 'Định dạng nào sau đây là lựa chọn tối ưu nhất để hai Microservice nội bộ (viết bằng Go và Rust) trao đổi 80.000 sự kiện/giây với băng thông và độ trễ thấp nhất?',
      options: [
        'XML kết hợp kiểm định lược đồ XSD Schema và chữ ký điện tử XMLDSig cho từng gói tin',
        '`application/x-www-form-urlencoded` chạy trên kết nối HTTP/1.1 Keep-Alive truyền thống',
        'Protocol Buffers (**Protobuf**) trên gRPC dùng mã hóa nhị phân theo Field Tag',
        'JSON văn bản kết hợp mã hóa toàn bộ trường nhị phân sang chuỗi Base64 gửi qua REST',
      ],
      correctIndex: 2,
      explanation: 'Protobuf loại bỏ hoàn toàn tên trường văn bản lặp lại, nén nhị phân nhỏ hơn JSON 70–80%, giải mã nhanh gấp 5–10× và bảo vệ kiểu dữ liệu nghiêm ngặt giữa Go và Rust.',
    },
  ],
  interview: [
    {
      question: 'Trong MySQL, sự khác biệt sống còn giữa charset `utf8` (còn gọi là `utf8mb3`) và `utf8mb4` là gì? Nếu thiết kế DB mới bạn chọn cái nào?',
      answer:
        'Trong MySQL, `utf8` cổ điển là một giới hạn lịch sử chỉ hỗ trợ tối đa **3 byte cho mỗi ký tự**, đủ cho tiếng Anh và hầu hết tiếng Việt nhưng sẽ **báo lỗi `Incorrect string value`** ngay khi người dùng nhập các ký tự 4 byte như **Emoji (`🍜`, `❤️`, `🇻🇳`)** hoặc một số ký tự toán học/chữ Hán mở rộng. `utf8mb4` hỗ trợ đầy đủ 4 byte theo đúng chuẩn UTF-8 thực thụ — luôn bắt buộc dùng `utf8mb4` (và collation `utf8mb4_0900_ai_ci` hoặc `utf8mb4_unicode_ci`) cho mọi cơ sở dữ liệu mới.',
    },
    {
      question: 'Tại sao Protocol Buffers (Protobuf) lại hỗ trợ tiến hóa lược đồ (Schema Evolution — thêm/bỏ trường mà không làm sập phiên bản app cũ) mượt mà hơn nhiều định dạng nhị phân khác?',
      answer:
        'Vì Protobuf định danh từng trường trên đường dây bằng **Field Tag (số thứ tự nguyên `1, 2, 3...`)** chứ không phụ thuộc vào tên biến hay vị trí byte cố định. Khi phiên bản mới thêm trường mới có tag `5`, client cũ chưa biết tag `5` sẽ đơn giản bỏ qua an toàn mà không crash; khi client cũ gửi thiếu tag `5`, server mới tự gán giá trị mặc định. Quy tắc bất di bất dịch là **không bao giờ tái sử dụng (reuse) số tag đã xóa** (phải đánh dấu `reserved`) và không đổi kiểu dữ liệu không tương thích của một tag đang dùng.',
    },
    {
      question: 'Khi thiết kế API nhận file upload qua `multipart/form-data`, bạn áp dụng những biện pháp bảo mật nào để chặn kẻ tấn công upload mã độc giả dạng ảnh?',
      answer:
        'Tôi áp dụng phòng thủ 5 lớp: (1) **Không tin phần mở rộng `.jpg` hay header `Content-Type`** do client gửi — luôn kiểm tra **Magic Bytes** ở đầu file (ví dụ JPEG bắt đầu bằng `FF D8 FF`, PNG là `89 50 4E 47`); (2) **Giới hạn dung lượng tối đa ngay ở tầng streaming parser** (và NGINX `client_max_body_size`) để chặn tấn công làm đầy đĩa; (3) **Đổi tên file sang UUID ngẫu nhiên** để chống Path Traversal (`../../`); (4) **Tái mã hóa ảnh (Re-encode sang WebP/JPEG)** qua thư viện như `sharp` để loại bỏ siêu dữ liệu EXIF và mọi mã độc ẩn trong ảnh (Polyglot file); và (5) **Lưu ở Object Storage riêng biệt**, không có quyền thực thi script và phục vụ qua domain tách biệt.',
    },
  ],
  deliverable: {
    title: 'Thiết kế định dạng dữ liệu, `Content-Type` & xử lý UTF-8 cho 4 tình huống thực tế',
    brief: `Với 4 bài toán kỹ thuật sau, hãy chỉ định chính xác **định dạng dữ liệu**, **header \`Content-Type\`**, **các cạm bẫy cần tránh** và giải thích ngắn gọn lý do:
1) Endpoint trao đổi mã OAuth2 (\`/oauth/token\`) theo chuẩn RFC 6749 gửi \`grant_type\`, \`client_id\`, \`code\`.
2) API tạo đơn hàng thương mại điện tử gồm mảng nhiều sản phẩm, địa chỉ lồng nhau và mã đơn Snowflake ID 64-bit.
3) Màn hình xác thực eKYC gửi ảnh CCCD (3 MB) kèm họ tên tiếng Việt có dấu trong cùng 1 request.
4) Luồng đồng bộ 60.000 sự kiện chấm điểm gian lận/giây giữa 2 Microservices nội bộ (Go ↔ Rust).`,
    rubric: [
      '30% Chọn chính xác cả 4 định dạng (`x-www-form-urlencoded`, `application/json`, `multipart/form-data`, `Protobuf/gRPC`)',
      '25% Ghi đúng header `Content-Type` tương ứng (bao gồm lưu ý để trình duyệt tự sinh `boundary` cho `FormData`)',
      '25% Chỉ ra các bẫy sản xuất cụ thể: chuỗi hóa Snowflake ID 64-bit, tránh Base64 +33%, kiểm tra Magic Bytes',
      '20% Giải thích rõ cấu hình UTF-8 / `utf8mb4` đảm bảo không lỗi font tiếng Việt và Emoji',
    ],
    sampleSolution: `### 1. Trao đổi OAuth2 Token (\`/oauth/token\`)
- **Định dạng & Header**: \`Content-Type: application/x-www-form-urlencoded\`
- **Lý do**: Chuẩn RFC 6749 bắt buộc dùng định dạng phẳng \`key=value&...\` gọn nhẹ, tương thích 100% với mọi thư viện và Identity Provider (Google, Auth0, Keycloak).

### 2. Tạo đơn hàng đa tầng kèm Snowflake ID 64-bit
- **Định dạng & Header**: \`Content-Type: application/json; charset=utf-8\`
- **Lý do & Cạm bẫy cần tránh**: Biểu diễn sạch mảng sản phẩm và object địa chỉ lồng nhau, dễ debug trên Web/Mobile. **Bắt buộc trả Snowflake ID 64-bit dưới dạng chuỗi** (\`"orderId": "7289104829104829183"\`) để tránh trình duyệt JavaScript làm tròn sai do giới hạn \`2⁵³ - 1\`, và dùng số nguyên đơn vị nhỏ nhất (VND) cho giá tiền.

### 3. Màn hình eKYC gửi ảnh CCCD (3 MB) + Họ tên tiếng Việt
- **Định dạng & Header**: \`Content-Type: multipart/form-data; boundary=...\` (KHÔNG tự set cứng header trong \`fetch()\` khi gửi \`FormData\` để trình duyệt tự gắn \`boundary\`).
- **Lý do & Bảo mật**: Truyền thẳng byte ảnh nhị phân nguyên bản và stream được trên server, tránh phình 33% dung lượng và ngốn RAM như Base64. Backend phải đọc **Magic Bytes** xác thực đúng file ảnh thật, đổi tên file sang UUID, và đảm bảo chuỗi họ tên tiếng Việt đi xuyên suốt **UTF-8 → MySQL \`utf8mb4\`**.

### 4. Đồng bộ 60.000 sự kiện gian lận/giây giữa Go ↔ Rust
- **Định dạng & Header**: **Protocol Buffers** (\`Content-Type: application/grpc\` / \`application/protobuf\`).
- **Lý do**: Nhị phân nén theo Field Tag nhỏ hơn JSON 70–80%, tốc độ serialize/deserialize nhanh gấp 5–10× tiết kiệm hàng loạt CPU, hỗ trợ số nguyên \`int64\` thật không lỗi làm tròn và dùng file \`.proto\` bảo vệ hợp đồng dữ liệu chặt chẽ giữa Go và Rust.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một REST API trả về tiếng Việt nhưng header chỉ ghi `Content-Type: application/json` (không có `; charset=utf-8`), liệu có bị lỗi font không? Còn với `text/csv` hoặc `text/html` thì sao?',
      expectedPoints: 'Theo **RFC 8259**, bảng mã chuẩn mặc định duy nhất của `application/json` trên mạng mở là **UTF-8**, nên các trình duyệt và JSON parser hiện đại luôn giải mã đúng UTF-8 mà không cần tham số `charset`. Tuy nhiên, với các định dạng `text/*` (`text/html`, `text/plain`, `text/csv`), nếu thiếu `charset=utf-8` trình duyệt hoặc Excel rất dễ fallback sang `Windows-1252` gây lỗi Mojibake — riêng file CSV mở trên Excel Windows còn cần thêm 3 byte **UTF-8 BOM (`\\uFEFF`)** ở đầu file.',
    },
    {
      role: 'Security Lead',
      question: 'Khi nhận file ảnh người dùng tải lên qua `multipart/form-data`, chỉ kiểm tra đuôi file `.jpg` và header `Content-Type: image/jpeg` đã đủ an toàn chưa? Kẻ tấn công có thể qua mặt bằng cách nào?',
      expectedPoints: 'HOÀN TOÀN CHƯA ĐỦ! Kẻ tấn công dễ dàng đổi tên file mã độc `.php`/`.html`/`.svg` thành `avatar.jpg` và tự sửa header `Content-Type: image/jpeg` bằng `curl.exe` hoặc Burp Suite. Server bắt buộc phải đọc **Magic Bytes** đầu file (`FF D8 FF` cho JPEG, `89 50 4E 47` cho PNG), tái mã hóa ảnh (re-encode) để loại bỏ payload ẩn, đặt tên file ngẫu nhiên bằng UUID chống Path Traversal và lưu trên Object Storage không có quyền thực thi mã.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Hệ thống backend Node.js có 2 GB RAM bỗng dưng bị OOM Crash (tràn bộ nhớ chết container) đúng lúc có chiến dịch khuyến mãi cho phép người dùng nộp ảnh hóa đơn. Kiểm tra code thấy team đang nhận ảnh qua JSON Base64. Bạn phân tích cơ chế sập và hướng khắc phục ngay lập tức?',
      expectedPoints: 'Mỗi ảnh 6 MB chuyển sang Base64 phình thành 8 MB chuỗi JSON. Khi Node.js chạy `express.json()` và `JSON.parse()`, chuỗi 8 MB + object JS + bước `Buffer.from(b64, "base64")` khiến 1 request chiếm tức thời **25–40 MB RAM** trong V8 Heap (chưa kịp Garbage Collect). Chỉ cần 50–80 người bấm nộp cùng giây là vượt trần 2 GB RAM và bị Linux OOM Killer giết chết! Khắc phục: (1) Ngắn hạn: đặt trần `limit` payload nhỏ lại và bật nén ảnh ở phía client trước khi gửi; (2) Dài hạn triệt để: chuyển sang **`multipart/form-data` streaming** hoặc **Presigned URL đẩy thẳng lên S3/R2** để 0 byte ảnh đi qua RAM của Node.js!',
    },
  ],
};

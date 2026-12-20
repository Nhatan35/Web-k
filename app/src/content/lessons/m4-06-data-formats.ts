import type { Lesson } from '../../types';

export const m4_06_data_formats: Lesson = {
  slug: 'm4-06-data-formats',
  module: 4,
  order: 6,
  code: '4.6',
  title: 'Định dạng dữ liệu: JSON, Form, Multipart & Protobuf',
  subtitle: 'Hiểu bản chất Content-Type trên đường dây: so sánh JSON, XML, Form URL-Encoded, Multipart (upload file), Protobuf và giải mã tận gốc lỗi font tiếng Việt UTF-8.',
  minutes: 16,
  level: 'beginner',
  outcomes: [
    'Phân biệt chính xác 5 định dạng truyền dữ liệu phổ biến: JSON, XML, `application/x-www-form-urlencoded`, `multipart/form-data` và Protobuf',
    'Giải thích cách `multipart/form-data` tách file nhị phân và chữ bằng chuỗi `boundary`, cũng như tại sao KHÔNG nên nhét file lớn vào JSON Base64',
    'Hiểu cách hoạt động của bảng mã UTF-8 (1–4 byte) và chẩn đoán nhanh nguyên nhân lỗi hiển thị tiếng Việt (`Phá»Ÿ BÃ²` hay `???`)',
    'Chọn đúng định dạng dữ liệu và header `Content-Type` cho từng loại API thực tế',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt / App', sublabel: 'Đóng gói (Serialize)', x: 140, y: 230 },
    { id: 'wire', kind: 'router', label: 'Đường truyền HTTP', sublabel: 'Chuỗi byte + Content-Type', x: 460, y: 230 },
    { id: 'server', kind: 'server', label: 'Backend Parser', sublabel: 'Giải mã (Deserialize)', x: 780, y: 150 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'UTF-8 (utf8mb4)', x: 780, y: 330 },
  ],
  edges: [
    { from: 'browser', to: 'wire', label: 'Encode Bytes' },
    { from: 'wire', to: 'server', label: 'Header Content-Type' },
    { from: 'server', to: 'db', label: 'Lưu chữ tiếng Việt' },
  ],
  steps: [
    {
      title: 'Bản chất mạng: Internet chỉ truyền dãy bit 0 & 1 — cần `Content-Type` để hiểu!',
      shortTitle: 'Chuỗi byte',
      phase: 'problem',
      body: 'Trên cáp mạng không hề có "object JavaScript" hay "tấm ảnh JPG" — mọi thứ đều bị nghiền thành một dãy byte! Nếu Client gửi JSON nhưng quên báo hoặc khai sai `Content-Type`, Server đọc nhầm định dạng và trả lỗi `415 Unsupported Media Type` hoặc dữ liệu rỗng `undefined`!',
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['wire'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'Body: {"name":"An"} (Thiếu Content-Type)' },
        { from: 'wire', to: 'server', type: 'error', label: 'Server không biết parse kiểu gì → 415!' },
      ],
      metrics: { 'Bắt buộc': 'Header Content-Type', 'Mã lỗi sai loại': '415 Unsupported Media Type' },
    },
    {
      title: 'Form truyền thống (`application/x-www-form-urlencoded`)',
      shortTitle: 'Form URL',
      phase: 'solution',
      body: 'Khi bạn bấm nút gửi một `<form>` HTML mặc định, trình duyệt ghép cặp `key=value` ngăn bởi dấu `&` và mã hóa ký tự đặc biệt thành `%XX` (ví dụ `name=Ph%E1%BB%9F+B%C3%B2&qty=2`). Cực gọn cho form đăng nhập, OAuth2 token, nhưng **không diễn đạt được object lồng nhau hay file nhị phân**.',
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['browser'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'name=Ph%E1%BB%9F+B%C3%B2&qty=2' },
        { from: 'wire', to: 'server', type: 'response', label: 'Parse thành { name: "Phở Bò", qty: "2" }' },
      ],
      metrics: { 'Kiểu dữ liệu': 'Toàn bộ là chuỗi (string)', 'Dùng cho': 'HTML Form, OAuth2' },
    },
    {
      title: 'JSON (`application/json`) — Ngôn ngữ chung của API Web & Mobile',
      shortTitle: 'JSON API',
      phase: 'solution',
      body: 'JSON hỗ trợ rõ ràng số, boolean, mảng, object lồng nhau và cực kỳ gọn nhẹ so với XML (không còn thẻ đóng mở rườm rà `<price>50000</price>`). Trình duyệt, Node.js, Python, Go, Java đều có bộ parse JSON tích hợp sẵn!',
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'Content-Type: application/json' },
        { from: 'wire', to: 'server', type: 'request', label: '{"dish":"Phở Bò","price":55000,"spicy":true}' },
        { from: 'server', to: 'browser', type: 'response', label: '201 Created' },
      ],
      metrics: { 'Ưu điểm': 'Người đọc được, giữ kiểu', 'Nhược điểm': 'Không truyền trực tiếp binary' },
    },
    {
      title: 'Multipart (`multipart/form-data`) — Gửi kèm chữ và file ảnh/PDF nguyên gốc!',
      shortTitle: 'Multipart File',
      phase: 'solution',
      body: 'Để upload ảnh đại diện kèm tên người dùng trong 1 request, HTTP chia thân gói tin thành nhiều "ngăn" ngăn cách bởi chuỗi phân ranh giới `boundary=----WebKitFormBoundary...`. Mỗi ngăn có `Content-Type` riêng: ngăn chữ là `text/plain`, ngăn ảnh gửi thẳng **byte nhị phân gốc** không bị phình 33% như Base64!',
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['wire', 'server'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'multipart/form-data; boundary=---abc' },
        { from: 'wire', to: 'server', type: 'event', label: 'Part 1: name="An" | Part 2: avatar.jpg (raw bytes)' },
      ],
      metrics: { 'Phình dung lượng': '≈ 0% (so với +33% Base64)', 'Dùng cho': 'Upload file vừa/nhỏ' },
    },
    {
      title: 'Protobuf (`application/protobuf`) — Siêu nhỏ gọn cho Microservices',
      shortTitle: 'Protobuf',
      phase: 'solution',
      body: 'Khi hai máy chủ nội bộ cần trao đổi hàng trăm nghìn gói/giây, Protobuf bỏ hết dấu ngoặc, dấu nháy và tên trường văn bản, đóng gói thẳng thành luồng byte nhị phân theo file `.proto`. Dung lượng chỉ bằng 20–30% JSON!',
      visibleNodes: ['browser', 'wire', 'server'],
      highlight: ['wire'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: '0a 09 50 68 e1 bb 9f ... (Nhị phân 24B)' },
        { from: 'wire', to: 'server', type: 'response', label: 'Giải mã siêu tốc bằng .proto' },
      ],
      metrics: { 'Kích thước': 'Nhỏ nhất (giảm 70–80%)', 'Dễ đọc bằng mắt': 'Không' },
    },
    {
      title: 'Giải mã lỗi font tiếng Việt (`Phá»Ÿ BÃ²` / `???`): Chuẩn hóa UTF-8 toàn tuyến!',
      shortTitle: 'UTF-8 Việt',
      phase: 'recap',
      body: 'Chữ `ở` trong tiếng Việt cần **3 byte** trong UTF-8 (`E1 BB 9F`). Nếu Client gửi UTF-8 nhưng Server/DB lại giải mã nhầm bằng bảng mã Tây Âu `ISO-8859-1` (1 byte/ký tự), 3 byte đó biến thành 3 chữ rác `á»Ÿ` (Mojibake)! Quy tắc bất di bất dịch: đồng bộ **UTF-8 (`utf8mb4`)** từ Frontend → Header → Backend → Database.',
      callouts: [
        { kind: 'good', title: 'Mẹo nhớ cho MySQL', text: 'Trong MySQL, bảng mã `utf8` cũ chỉ chứa tối đa 3 byte nên lưu Emoji (🍜) sẽ lỗi! Bắt buộc dùng `utf8mb4` (đủ 4 byte UTF-8).' },
      ],
      visibleNodes: ['browser', 'wire', 'server', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'browser', to: 'wire', type: 'request', label: 'charset=utf-8: "Phở Bò 🍜"' },
        { from: 'server', to: 'db', type: 'event', label: 'INSERT utf8mb4 → Lưu trọn vẹn!' },
      ],
      metrics: { 'ASCII (A-Z)': '1 byte', 'Tiếng Việt có dấu': '2–3 bytes', 'Emoji 🍜': '4 bytes' },
    },
  ],
  theory: {
    intro:
      'Mọi giao tiếp trên Web đều cần một bước chuyển đổi gọi là **Serialization** (đóng gói cấu trúc dữ liệu trong RAM thành dãy byte để gửi qua mạng) và **Deserialization** (dựng lại dữ liệu ở đầu nhận). Chọn sai định dạng hoặc sai bảng mã là nguồn gốc của hàng loạt lỗi hiệu năng và lỗi font khó chịu.',
    beginnerAnalogy: {
      headline: 'Các định dạng dữ liệu giống như các cách bạn "đóng gói đồ gửi chuyển phát nhanh"!',
      story:
        '- **`x-www-form-urlencoded`**: Giống **tờ bưu thiếp ngắn** ghi vội `ten=An&tuoi=20`. Gọn nhẹ, rẻ tiền, nhưng không thể nhét thêm hộp quà hay ảnh vào được.\n- **`JSON`**: Giống **tờ đơn kê khai in sẵn rõ ràng** có mục lớn, mục con, danh sách hàng hóa — ai nhìn vào cũng đọc hiểu ngay.\n- **`XML`**: Giống **hồ sơ hành chính cổ điển** phải đóng dấu mở ngoặc đóng ngoặc cẩn thận từng dòng (`<ten>An</ten>`), rất chặt chẽ (hay gặp ở Hóa đơn điện tử, ngân hàng cũ) nhưng hơi dài dòng.\n- **`multipart/form-data`**: Giống **thùng carton có nhiều vách ngăn** (`boundary`): ngăn 1 để tờ giấy ghi tên khách, ngăn 2 để nguyên cuốn album ảnh thật mà không phải ngồi vẽ lại ảnh thành chữ!\n- **`Protobuf`**: Giống **thùng hàng hút chân không nén chặt** dán mã vạch — chở được nhiều hàng gấp 5 lần trên cùng một chuyến xe tải, chỉ cần kho hai đầu có chung máy quét mã (`.proto`).',
      mapping: [
        { realLife: 'Tờ bưu thiếp `key=value` đơn giản', techConcept: '`application/x-www-form-urlencoded`', meaning: 'Định dạng mặc định của `<form>` HTML và OAuth2 token.' },
        { realLife: 'Tờ kê khai đa tầng ai cũng đọc được', techConcept: '`application/json`', meaning: 'Tiêu chuẩn phổ biến nhất cho REST/GraphQL API hiện đại.' },
        { realLife: 'Thùng hàng có vách ngăn chở cả giấy tờ lẫn ảnh thật', techConcept: '`multipart/form-data`', meaning: 'Truyền hỗn hợp trường văn bản và file nhị phân không bị phình 33%.' },
        { realLife: 'Thùng hút chân không nén bằng mã vạch', techConcept: 'Protocol Buffers (`Protobuf`)', meaning: 'Nhị phân siêu nhỏ, siêu nhanh cho Microservices/gRPC.' },
      ],
    },
    sections: [
      {
        heading: '1. Bảng so sánh toàn diện 5 định dạng dữ liệu trên Web',
        paragraphs: [
          'Cùng biểu diễn một bản ghi nhỏ, nhưng kích thước, tốc độ và ngữ cảnh sử dụng của 5 định dạng khác nhau rõ rệt:',
        ],
        table: {
          headers: ['Định dạng', 'Header `Content-Type`', 'Dạng', 'Hỗ trợ File nhị phân?', 'Trường hợp tối ưu'],
          rows: [
            ['JSON', '`application/json`', 'Văn bản (UTF-8)', 'Không (phải mã hóa Base64 phình +33%)', 'REST/GraphQL API, Web & Mobile app'],
            ['XML', '`application/xml`', 'Văn bản', 'Không (Base64 / MTOM)', 'Hóa đơn điện tử VN (Thông tư 78), SOAP ngân hàng, RSS'],
            ['Form URL-Encoded', '`application/x-www-form-urlencoded`', 'Văn bản', 'Không', 'HTML Form cơ bản, OAuth2 `/oauth/token`'],
            ['Multipart Form', '`multipart/form-data; boundary=...`', 'Văn bản + Nhị phân', '**Có (nguyên bản)**', 'Upload ảnh/PDF kèm metadata (≤ vài chục MB)'],
            ['Protobuf', '`application/protobuf` / `application/grpc`', 'Nhị phân hoàn toàn', '**Có (`bytes`)**', 'gRPC Microservices, IoT, dữ liệu băng thông lớn'],
          ],
        },
      },
      {
        heading: '2. Giải phẫu thực tế một gói `multipart/form-data` & Cơ chế UTF-8',
        paragraphs: [
          'Dưới đây là chính xác những gì trình duyệt gửi lên đường dây khi bạn tải lên một tấm ảnh đại diện kèm tên tiếng Việt:',
        ],
        code: {
          language: 'http',
          caption: 'Request HTTP thực tế của multipart/form-data với boundary phân cách',
          content: `POST /v1/profile HTTP/1.1
Host: api.shop.vn
Content-Type: multipart/form-data; boundary=----Boundary7MA4YWxk

------Boundary7MA4YWxk
Content-Disposition: form-data; name="fullName"

Nguyễn Văn Phở
------Boundary7MA4YWxk
Content-Disposition: form-data; name="avatar"; filename="anh-dai-dien.jpg"
Content-Type: image/jpeg

<... Dãy byte nhị phân nguyên bản của file JPG nằm ngay tại đây ...>
------Boundary7MA4YWxk--`,
        },
        bullets: [
          '**UTF-8 (Variable-length encoding)**: Ký tự tiếng Anh ASCII (`A-Z`, `0-9`) chỉ tốn **1 byte** (tương thích ngược 100% với ASCII); tiếng Việt có dấu (`ơ`, `ư`, `ậ`) tốn **2 đến 3 byte**; các biểu tượng cảm xúc Emoji (`🇻🇳`, `🍜`) tốn **4 byte**.',
          '**Lỗi Mojibake (`Nguyá»…n VÄƒn Phá»Ÿ`)**: Xảy ra khi bên gửi mã hóa bằng **UTF-8** nhưng bên nhận lại đọc nhầm bằng **Windows-1252 / ISO-8859-1** (đọc từng byte rời thành 1 ký tự Latin).',
          '**Lỗi dấu chấm hỏi (`Nguy?n V?n Ph?`)**: Xảy ra khi dữ liệu UTF-8 bị ghi vào cột Database chỉ hỗ trợ ASCII/Latin1 — lúc này thông tin dấu tiếng Việt đã **bị mất vĩnh viễn**!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Nhồi file ảnh/PDF vào JSON dưới dạng Base64 (`"avatar": "data:image/png;base64,..."`)',
        scenario: 'Lập trình viên ngại cấu hình `multipart/form-data` nên chuyển tấm ảnh 9 MB sang chuỗi Base64 rồi nhét vào body JSON.',
        impact: 'Base64 mã hóa mỗi 3 byte thành 4 ký tự ASCII → **dung lượng phình thêm 33%** (9 MB thành 12 MB)! Tệ hơn, Backend phải đọc toàn bộ 12 MB chuỗi JSON khổng lồ vào RAM để `JSON.parse()` cùng lúc thay vì stream từng mảnh ra đĩa → dễ gây tràn bộ nhớ (Out-Of-Memory)!',
        mitigation: 'Chỉ dùng Base64 cho icon tí hon vài KB. File trung bình (≤ 10–20 MB) dùng `multipart/form-data` (streaming parser như `busboy`/`multer`); file lớn hơn dùng **Presigned URL** (Bài 4.7).',
      },
      {
        title: 'Mất độ chính xác số nguyên lớn (> 2⁵³ - 1) trong JSON JavaScript!',
        scenario: 'Backend Java/Go trả về Snowflake ID 64-bit dạng số trong JSON: `{ "orderId": 7289104829104829183 }`.',
        impact: 'Kiểu `Number` trong JavaScript tuân theo IEEE 754 (chính xác tối đa tới `9007199254740991 ≈ 9 × 10¹⁵`). Khi trình duyệt chạy `JSON.parse()`, ID bị **làm tròn âm thầm thành `7289104829104829000`** — gọi API xóa hoặc xem đơn bị sai sang đơn người khác!',
        mitigation: 'Luôn trả về các ID 64-bit (Snowflake ID, Twitter ID) và số tiền thập phân chính xác (như USD cents/VND hoặc BigDecimal) dưới dạng **chuỗi (`"7289104829104829183"`)** trong JSON!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết lập header khi dùng `fetch()` gửi `FormData` trong JavaScript',
        junior: 'Tự tay viết `headers: { "Content-Type": "multipart/form-data" }` khi gửi `FormData` → thiếu mất phần `; boundary=...`, khiến Server không tìm thấy vách ngăn và báo lỗi `Multipart: Boundary not found`!',
        senior: 'Khi truyền đối tượng `FormData` vào `fetch(url, { method: "POST", body: formData })`, **KHÔNG tự set `Content-Type`** — để trình duyệt tự động sinh chuỗi `boundary` ngẫu nhiên và tự gắn đúng header hoàn chỉnh!',
      },
      {
        topic: 'Xử lý lỗi font tiếng Việt khi mở file CSV xuất từ Web trên Excel',
        junior: 'Xuất file CSV mã hóa UTF-8 thuần, khách mở bằng Microsoft Excel trên Windows thấy toàn `Nguyá»…n VÄƒn An` rồi đổ lỗi cho máy khách.',
        senior: 'Thêm 3 byte **UTF-8 BOM (`\\uFEFF`)** ở đầu file CSV khi xuất báo cáo cho người dùng cuối dùng Excel Windows, đồng thời trả header `Content-Type: text/csv; charset=utf-8`.',
      },
    ],
    myths: [
      {
        myth: 'XML đã hoàn toàn chết và không bao giờ còn gặp trong công việc lập trình hiện đại.',
        truth:
          'Sai! Tại Việt Nam và thế giới, XML vẫn là chuẩn bắt buộc trong **Hóa đơn điện tử Tổng cục Thuế (Thông tư 78)**, hệ thống liên ngân hàng (ISO 20022), dịch vụ hàng không và cấu hình chữ ký số (XMLDSig) nhờ có XSD Schema kiểm định cực kỳ nghiêm ngặt.',
      },
    ],
    references: [
      { label: 'RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format', url: 'https://datatracker.ietf.org/doc/html/rfc8259' },
      { label: 'RFC 7578 — Returning Values from Forms: multipart/form-data', url: 'https://datatracker.ietf.org/doc/html/rfc7578' },
      { label: 'Joel Spolsky — The Absolute Minimum Every Software Developer Must Know About Unicode', url: 'https://www.joelonsoftware.com/2003/10/08/the-absolute-minimum-every-software-developer-absolutely-positively-must-know-about-unicode-and-character-sets-no-excuses/' },
    ],
  },
  realWorld: [
    {
      app: 'Hệ thống Hóa đơn điện tử Việt Nam & Ngân hàng',
      tag: 'XML vs JSON thực tế',
      title: 'Tại sao hóa đơn điện tử tải về luôn là file `.xml` chứ không phải `.json`?',
      story:
        'Khi mua hàng tại Thế Giới Di Động hay đặt xe Grab xuất hóa đơn công ty, file gốc mang giá trị pháp lý luôn là `.xml` tuân theo chuẩn Tổng cục Thuế. Lý do là hệ sinh thái chữ ký số pháp lý (XML Digital Signature - XAdES) và bộ kiểm định cấu trúc XSD đã được chuẩn hóa toàn cầu từ lâu; trong khi đó các API nội bộ của ứng dụng bán hàng vẫn dùng JSON để giao tiếp với Mobile/Web.',
      takeaway: 'Kỹ sư thực chiến cần đọc hiểu cả JSON lẫn XML/Multipart/Protobuf để làm việc mượt với mọi hệ thống.',
    },
  ],
  lab: {
    summary: 'Kiểm chứng trực tiếp số byte của chữ tiếng Việt trong UTF-8 và quan sát gói tin `multipart/form-data` thật do `curl` tạo ra.',
    tools: ['Terminal', 'Node.js', 'curl'],
    steps: [
      {
        title: 'Đo số byte thực tế của chuỗi tiếng Việt & Emoji trong UTF-8',
        instruction: 'Chạy lệnh Node.js sau để thấy sự khác biệt giữa `.length` (số đơn vị UTF-16) và số byte UTF-8 thật truyền qua mạng.',
        command: 'node -e "for (const s of [\'A\', \'ở\', \'Phở Bò\', \'🍜\']) console.log(s, \'| utf8 bytes:\', Buffer.byteLength(s, \'utf8\'), \'| hex:\', Buffer.from(s, \'utf8\').toString(\'hex\'))"',
        expectedOutput: 'A | utf8 bytes: 1 | hex: 41\nở | utf8 bytes: 3 | hex: e1bb9f\nPhở Bò | utf8 bytes: 9 ...\n🍜 | utf8 bytes: 4 | hex: f09f8d9c',
      },
      {
        title: 'Xem cấu trúc gói `multipart/form-data` gửi đi qua `curl -v`',
        instruction: 'Gửi thử một request `multipart/form-data` tới `https://httpbin.org/post` và xem header `boundary` tự động sinh ra.',
        command: 'curl.exe -v -F "name=Phở Bò" -F "note=Không hành" https://httpbin.org/post',
        expectedOutput: 'Content-Type: multipart/form-data; boundary=------------------------...',
        tip: 'Chú ý cờ `-F` của `curl` tự động dùng `multipart/form-data`, còn cờ `-d` dùng `application/x-www-form-urlencoded`!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng `fetch` với `new FormData()` trong trình duyệt, tự tay gán `headers: { "Content-Type": "multipart/form-data" }` lại làm hỏng request?',
      'Vì sao lưu chuỗi `"Phở 🍜"` vào bảng MySQL dùng `utf8` (utf8mb3) lại gây lỗi SQL?',
    ],
  },
  quiz: [
    {
      id: 'm4-06-q1',
      kind: 'single',
      prompt: 'Nhược điểm lớn nhất khi nhét một file ảnh 15 MB vào body JSON dưới dạng chuỗi Base64 là gì?',
      options: [
        'JSON không hỗ trợ chuỗi dài quá 100 ký tự',
        'Dung lượng bị phình thêm khoảng 33% và server phải nạp toàn bộ chuỗi JSON khổng lồ vào RAM để parse cùng lúc',
        'Ảnh sẽ tự động bị chuyển thành đen trắng',
        'Trình duyệt chặn không cho gửi ảnh qua HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Base64 mã hóa 3 byte thành 4 ký tự (+33% băng thông) và buộc `JSON.parse()` cấp phát bộ nhớ lớn đột ngột thay vì streaming từng khối byte nhị phân.',
    },
    {
      id: 'm4-06-q2',
      kind: 'single',
      prompt: 'Trong header `Content-Type: multipart/form-data; boundary=----WebKit123`, tham số `boundary` dùng để làm gì?',
      options: [
        'Mã hóa mật khẩu người dùng',
        'Đánh dấu chuỗi phân cách giữa các phần (field chữ và file nhị phân) trong phần thân request',
        'Giới hạn kích thước tối đa của file tải lên',
        'Chỉ định ngôn ngữ hiển thị là tiếng Việt',
      ],
      correctIndex: 1,
      explanation: '`boundary` là chuỗi ranh giới duy nhất giúp server cắt chính xác phần thân request thành từng ngăn dữ liệu và từng file riêng biệt.',
    },
    {
      id: 'm4-06-q3',
      kind: 'incident',
      context: 'Khách hàng phản ánh tên hiển thị trên website sau khi lưu vào hệ thống biến từ `"Nguyễn Thị Hằng"` thành `"Nguyá»…n Thá»‹ Háº±ng"`.',
      prompt: 'Nguyên nhân chính xác của hiện tượng lỗi font (Mojibake) này là gì?',
      options: [
        'Bàn phím khách hàng bị hỏng bộ gõ Unikey',
        'Dữ liệu được mã hóa bằng **UTF-8** (nhiều byte cho 1 chữ tiếng Việt) nhưng một khâu đọc/hiển thị lại giải mã nhầm bằng bảng mã 1-byte như **ISO-8859-1 / Windows-1252**',
        'Mạng Wi-Fi bị rớt gói tin',
        'Do API dùng REST thay vì GraphQL',
      ],
      correctIndex: 1,
      explanation: 'Khi các byte UTF-8 của chữ tiếng Việt (ví dụ `ễ` = `E1 BB 85`) bị đọc sai bằng bảng mã 1-byte Latin-1, mỗi byte bị hiển thị thành 1 ký tự Tây Âu lạ lẫm tạo ra chuỗi rác Mojibake.',
    },
    {
      id: 'm4-06-q4',
      kind: 'single',
      prompt: 'Khi Frontend gửi `FormData` bằng `fetch(url, { method: "POST", body: formData })`, cách thiết lập header `Content-Type` nào là ĐÚNG?',
      options: [
        'Bắt buộc tự set `"Content-Type": "application/json"`',
        'Bắt buộc tự set `"Content-Type": "multipart/form-data"` (không kèm boundary)',
        '**Không tự set `Content-Type`** để trình duyệt tự điền `multipart/form-data; boundary=...` chính xác',
        'Set `"Content-Type": "text/html"`',
      ],
      correctIndex: 2,
      explanation: 'Nếu bạn tự ghi đè `Content-Type: multipart/form-data` mà thiếu chuỗi `boundary` khớp với phần body do trình duyệt sinh ra, server sẽ không thể tách các phần và báo lỗi.',
    },
    {
      id: 'm4-06-q5',
      kind: 'single',
      prompt: 'Vì sao các hệ thống lớn thường trả về ID 64-bit (như `7289104829104829183`) dưới dạng **chuỗi (`string`)** trong JSON thay vì số (`number`)?',
      options: [
        'Vì JSON không có kiểu dữ liệu số',
        'Vì kiểu `Number` trong JavaScript chỉ chính xác tối đa tới `2⁵³ - 1` (`9007199254740991`), số lớn hơn sẽ bị làm tròn sai lệch ID',
        'Vì chuỗi truyền qua mạng nhanh hơn số',
        'Vì SQL không lưu được số nguyên 64-bit',
      ],
      correctIndex: 1,
      explanation: 'JavaScript sử dụng chuẩn dấu phẩy động 64-bit IEEE 754 nên mọi số nguyên vượt `Number.MAX_SAFE_INTEGER` (2⁵³ - 1) sẽ mất chữ số cuối khi `JSON.parse()`.',
    },
  ],
  interview: [
    {
      question: 'Trong MySQL, sự khác biệt sống còn giữa `utf8` (còn gọi `utf8mb3`) và `utf8mb4` là gì?',
      answer:
        'Trong MySQL, `utf8` cũ là một sai lầm lịch sử chỉ hỗ trợ tối đa **3 byte/ký tự**, nên không thể lưu được các ký tự 4 byte như **Emoji (`🍜`, `❤️`)** hay một số ký tự chữ Hán/Nôm mở rộng. `utf8mb4` hỗ trợ đầy đủ 4 byte chuẩn UTF-8 thực thụ — luôn phải chọn `utf8mb4` cho mọi cơ sở dữ liệu mới.',
    },
  ],
  deliverable: {
    title: 'Chọn định dạng dữ liệu & `Content-Type` tối ưu cho 4 bài toán thực tế',
    brief: `Với 4 tình huống sau, hãy chỉ rõ **định dạng dữ liệu**, **header \`Content-Type\`** chính xác và giải thích ngắn gọn lý do:
1) Form đăng nhập OAuth2 theo chuẩn RFC 6749 gửi \`grant_type\`, \`client_id\`, \`code\`.
2) App bán hàng tạo đơn hàng mới gồm danh sách nhiều sản phẩm và địa chỉ lồng nhau.
3) Người dùng tải lên ảnh CCCD (2 MB) kèm số CCCD trong 1 màn hình xác thực eKYC.
4) Hai microservice nội bộ (Go ↔ Rust) trao đổi 50.000 sự kiện chấm điểm gian lận/giây.`,
    rubric: [
      '40% Chọn đúng hoàn toàn cả 4 định dạng (`x-www-form-urlencoded`, `application/json`, `multipart/form-data`, `Protobuf/gRPC`)',
      '30% Ghi chính xác giá trị header `Content-Type` tương ứng (bao gồm lưu ý `boundary` cho multipart)',
      '30% Giải thích hợp lý ưu/nhược điểm (không dùng Base64 cho ảnh, lợi thế nhị phân cho 50k RPS)',
    ],
    sampleSolution: `- **1) OAuth2 Token Exchange:** \`application/x-www-form-urlencoded\` — Chuẩn RFC 6749 quy định rõ định dạng cặp \`key=value\` gọn nhẹ, tương thích mọi thư viện OAuth2.
- **2) Tạo đơn hàng đa cấp:** \`application/json; charset=utf-8\` — Biểu diễn sạch mảng sản phẩm và object địa chỉ lồng nhau, dễ debug, đa nền tảng hỗ trợ sẵn.
- **3) Upload ảnh CCCD 2 MB + số CCCD:** \`multipart/form-data; boundary=...\` — Gửi đồng thời trường text và byte ảnh nhị phân nguyên gốc, tránh phình 33% dung lượng như Base64.
- **4) 50.000 sự kiện/giây nội bộ Go ↔ Rust:** **Protocol Buffers** (\`application/grpc\`) — Nhị phân siêu nhỏ, giải mã nhanh gấp 5–10× JSON và có schema \`.proto\` bảo vệ kiểu dữ liệu giữa Go và Rust.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một API trả về dữ liệu tiếng Việt nhưng trong header lại thiếu `charset=utf-8` (chỉ ghi `Content-Type: application/json`), liệu nó có bị lỗi font không?',
      expectedPoints: 'Theo RFC 8259, chuẩn mặc định duy nhất của `application/json` trên mạng mở là **UTF-8**, nên các JSON parser hiện đại luôn đọc đúng UTF-8. Tuy nhiên, với `text/plain`, `text/html` hoặc `text/csv`, nếu thiếu `charset=utf-8` thì trình duyệt/Excel rất dễ fallback sang Windows-1252 và gây lỗi font Mojibake — nên luôn ghi rõ `charset=utf-8` cho các định dạng `text/*`.',
    },
    {
      role: 'Security Lead',
      question: 'Khi cho phép người dùng upload ảnh qua `multipart/form-data`, chỉ kiểm tra đuôi file `.jpg` và header `Content-Type: image/jpeg` đã đủ an toàn chưa?',
      expectedPoints: 'CHƯA ĐỦ! Kẻ tấn công dễ dàng đổi tên file mã độc `.php`/`.html` thành `shell.jpg` và giả mạo header `Content-Type: image/jpeg`. Server bắt buộc phải đọc **Magic Bytes** ở đầu file (ví dụ JPEG bắt đầu bằng `FF D8 FF`, PNG là `89 50 4E 47`), giới hạn dung lượng chặt, đổi tên file ngẫu nhiên (UUID) và lưu trên Object Storage tách biệt không có quyền thực thi mã.',
    },
  ],
};

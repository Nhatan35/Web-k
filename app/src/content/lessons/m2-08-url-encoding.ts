import type { Lesson } from '../../types';

export const m2_08_url_encoding: Lesson = {
  slug: 'm2-08-url-encoding',
  module: 2,
  order: 8,
  code: '2.8',
  title: 'URL đầy đủ & mã hóa ký tự (Percent-Encoding)',
  subtitle:
    'Mổ xẻ trọn vẹn 6 thành phần của một URL chuẩn RFC 3986, bí mật phần `#fragment` không bao giờ bay lên server, và cách mã hóa tiếng Việt có dấu cùng ký tự đặc biệt an toàn tuyệt đối.',
  minutes: 18,
  level: 'beginner',
  simulator: 'http-builder',
  practicalGoal: {
    goal: 'Phân tích rành mạch mọi thành phần của URL và xây dựng/giải mã URL an toàn trong JavaScript, Backend và API mà không dính lỗi cắt cụt từ khóa (&, #), lỗi tiếng Việt hay Double Encoding.',
    applications: [
      {
        situation: 'Xây dựng ô tìm kiếm, bộ lọc sản phẩm hoặc phân trang gọi API từ Frontend',
        howYouUseIt:
          'Dùng `new URL()` và `URLSearchParams` thay vì cộng chuỗi tay để từ khóa như `"H&M"`, `"C# developer"` hay `"áo dài đỏ"` không làm gãy URL hay mất nửa sau truy vấn.',
      },
      {
        situation: 'Debug bug tìm kiếm ra 0 kết quả dù sản phẩm có trong database hoặc lỗi 414 URI Too Long',
        howYouUseIt:
          'Soi tab Network phát hiện lỗi Double Encoding (`%2520`, `%25C3%25A1`), ký tự `+` bị nhầm thành khoảng trắng, hoặc danh sách ID lọc quá dài cần chuyển sang `POST` Body.',
      },
      {
        situation: 'Chia sẻ link báo chí/sản phẩm sạch sẽ hoặc review bảo mật URL trên production',
        howYouUseIt:
          'Hiểu bản chất tham số theo dõi (`utm_source`, `fbclid`), hiểu vì sao server không đọc được `#fragment`, và tuyệt đối không đặt mật khẩu/API key nhạy cảm lên Query String.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'QA / Tester', 'SEO / Growth Engineer'],
  },
  outcomes: [
    'Tách chính xác 6 thành phần của URL chuẩn RFC 3986: Scheme, Host, Port, Path, Query String và Fragment (#)',
    'Giải thích vì sao phần `#Fragment` chỉ tồn tại ở trình duyệt và KHÔNG BAO GIỜ được gửi trong HTTP Request lên server',
    'Hiểu cơ chế Percent-Encoding (UTF-8 → `%XX`), phân biệt `%20` vs `+` và dùng đúng `encodeURIComponent` / `URLSearchParams` thay cho `encodeURI`',
    'Phân biệt rõ Path Parameter (`/products/101`) vs Query Parameter (`?sort=price&page=2`) và tránh các lỗi thực chiến như Double Encoding, `414 URI Too Long`',
  ],
  nodes: [
    { id: 'bar', kind: 'browser', label: 'Thanh địa chỉ', sublabel: 'https://shop.vn/s?q=áo#top', x: 155, y: 230 },
    { id: 'enc', kind: 'router', label: 'Bộ mã hóa URL', sublabel: 'Cắt #top · Mã hóa %C3%A1o', x: 500, y: 135 },
    { id: 'js', kind: 'browser', label: 'Trang Web / JS', sublabel: 'Giữ #reviews để cuộn', x: 500, y: 355 },
    { id: 'srv', kind: 'server', label: 'Web Server', sublabel: 'Chỉ nhận /s?q=%C3%A1o', x: 845, y: 230 },
  ],
  edges: [
    { from: 'bar', to: 'enc', label: 'Phân tích URL' },
    { from: 'enc', to: 'srv', label: 'Gửi HTTP Request' },
    { from: 'bar', to: 'js', label: 'Giữ #Fragment cục bộ', dashed: true },
    { from: 'srv', to: 'js', label: 'Trả HTML về trình duyệt', dashed: true },
  ],
  steps: [
    {
      title: 'Một đường link mua hàng bình thường chứa tới 6 mảnh thông tin riêng biệt!',
      shortTitle: '1. 6 phần URL',
      phase: 'setup',
      body: 'Hãy mổ xẻ URL `https://shopee.vn:443/search?keyword=áo dài&page=2#reviews`: nó gồm **6 phần** theo thứ tự cố định: (1) **Scheme** (`https`), (2) **Host** (`shopee.vn`), (3) **Port** (`443` — thường ẩn vì là mặc định của HTTPS), (4) **Path** (`/search`), (5) **Query String** (`?keyword=...&page=2`) và (6) **Fragment** (`#reviews`).',
      visibleNodes: ['bar', 'enc', 'srv'],
      highlight: ['bar'],
      packets: [],
      metrics: { 'Tổng thành phần': '6 phần', 'Port mặc định': '80 (HTTP) · 443 (HTTPS)' },
    },
    {
      title: 'Phân biệt Path (Định danh món đồ) và Query String (Bộ lọc phụ)',
      shortTitle: '2. Path/Query',
      phase: 'setup',
      body: 'Phần **Path** (`/products/101`) chỉ ra *chính xác tài nguyên bạn muốn lấy* (giống địa chỉ số nhà). Còn **Query String** đứng sau dấu `?` gồm các cặp `key=value` ngăn nhau bằng dấu `&` (`?color=red&sort=price&page=2`) dùng để *tìm kiếm, lọc, sắp xếp hoặc phân trang* không bắt buộc.',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng thiết kế URL',
          text: 'Path xác định "Lấy cái gì?" (`/users/42/orders`), còn Query xác định "Lọc / Sắp xếp thế nào?" (`?status=paid&limit=20`).',
        },
      ],
      visibleNodes: ['bar', 'srv'],
      highlight: ['bar', 'srv'],
      packets: [{ from: 'bar', to: 'srv', type: 'request', label: 'Path: /products/101 · Query: ?color=red' }],
      metrics: { 'Bắt đầu Query': 'Dấu ?', 'Nối tham số': 'Dấu &' },
    },
    {
      title: 'Vấn đề 1: Dấu cách và tiếng Việt có dấu phá hỏng gói tin HTTP!',
      shortTitle: '3. Bẫy khoảng',
      phase: 'problem',
      body: 'Nhớ lại bài 2.1: dòng đầu tiên của HTTP Request dùng **dấu cách** làm ranh giới giữa Method, Path và Phiên bản: `GET /search?q=áo dài HTTP/1.1`. Nếu trình duyệt gửi thẳng dấu cách thật trong `"áo dài"`, Server sẽ đếm thấy 4 từ thay vì 3, tưởng chữ `dài` là phiên bản HTTP rồi lập tức trả lỗi **`400 Bad Request`**! Ngoài ra, tiêu chuẩn URL cổ điển chỉ cho phép ký tự ASCII thuần.',
      visibleNodes: ['bar', 'enc'],
      highlight: ['enc'],
      packets: [{ from: 'bar', to: 'enc', type: 'error', label: 'GET /s?q=áo dài HTTP/1.1 → Gãy ở dấu cách!' }],
      metrics: { 'Ký tự an toàn': 'A-Z, a-z, 0-9, - _ . ~', 'Lỗi khi gửi thô': '400 Bad Request' },
    },
    {
      title: 'Vấn đề 2: Các ký tự đặc biệt `&`, `=`, `?`, `#` bị hiểu nhầm thành cấu trúc URL!',
      shortTitle: '4. Bẫy & và #',
      phase: 'problem',
      body: 'Giả sử khách gõ tìm thương hiệu **`"H&M"`** hoặc tuyển dụng **`"C# developer"`**. Nếu lập trình viên cộng chuỗi thô `"/search?q=" + input`: dấu **`&`** trong `"H&M"` sẽ bị Server hiểu nhầm là bắt đầu tham số mới tên `M` (nên `q` chỉ còn mỗi chữ `H`!); tệ hơn, dấu **`#`** trong `"C#"` làm trình duyệt cắt cụt toàn bộ phần phía sau!',
      callouts: [
        {
          kind: 'changed',
          title: 'Bug thực tế siêu phổ biến ở sản phẩm thật',
          text: 'Hàng trăm trang web tuyển dụng và thương mại điện tử bị hỏng khi khách tìm `"C#"`, `"C++"`, `"H&M"` hay `"50% off"` chỉ vì lập trình viên cộng chuỗi URL thủ công!',
        },
      ],
      visibleNodes: ['bar', 'enc', 'srv'],
      highlight: ['enc'],
      packets: [
        { from: 'bar', to: 'enc', type: 'error', label: 'q=H&M → Bị cắt thành q="H" và M=""!' },
      ],
      metrics: { 'Ký tự cấu trúc': '?  &  =  #  /  %', 'Hậu quả': 'Cắt cụt dữ liệu tìm kiếm' },
    },
    {
      title: 'Giải pháp: Percent-Encoding — đổi ký tự đặc biệt & UTF-8 thành mã `%XX`!',
      shortTitle: '5. %XX & UTF8',
      phase: 'solution',
      body: 'Chuẩn RFC 3986 quy định **Percent-Encoding**: chuyển ký tự cần mã hóa sang các byte **UTF-8** rồi viết từng byte bằng dấu `%` kèm 2 chữ số thập lục phân (Hex). Ví dụ: dấu cách (mã ASCII 32 = `0x20`) thành **`%20`**, dấu `&` thành **`%26`**, dấu `#` thành **`%23`**, còn chữ tiếng Việt **`á`** (2 byte UTF-8 là `C3` và `A1`) biến thành **`%C3%A1`**!',
      callouts: [
        {
          kind: 'good',
          title: 'Trình duyệt làm đẹp cho mắt bạn thấy',
          text: 'Trên thanh địa chỉ Chrome vẫn hiện chữ `"áo dài"` thân thiện cho bạn dễ đọc, nhưng ngay khi bấm Enter hoặc copy link, bên dưới dây mạng trình duyệt luôn gửi `%C3%A1o%20d%C3%A0i`!',
        },
      ],
      visibleNodes: ['bar', 'enc', 'srv'],
      highlight: ['enc', 'srv'],
      packets: [
        { from: 'bar', to: 'enc', type: 'request', label: 'H&M áo → H%26M%20%C3%A1o' },
        { from: 'enc', to: 'srv', type: 'request', label: 'GET /s?q=H%26M%20%C3%A1o HTTP/1.1 ✓' },
      ],
      metrics: { 'Chữ "á" UTF-8': '%C3%A1 (2 bytes)', 'Dấu &': '%26 · Dấu #: %23' },
    },
    {
      title: 'Vì sao dấu cách lúc thì là `%20`, lúc lại biến thành dấu `+`?',
      shortTitle: '6. %20 vs +',
      phase: 'solution',
      body: 'Bạn hay thấy Google Search hiện `?q=hoc+lap+trinh` còn một số link khác hiện `%20`. Điểm khác biệt rất rõ: trong **Path** (`/bai%201.pdf`), dấu cách **BẮT BUỘC là `%20`** (dấu `+` trong Path là ký tự dấu cộng thật). Còn riêng trong **Query String** chuẩn form HTML (`application/x-www-form-urlencoded`, mà `URLSearchParams` dùng), dấu cách được viết gọn thành **`+`**, còn dấu cộng thật (như `"C++"`) được mã hóa thành **`%2B`**!',
      visibleNodes: ['bar', 'enc', 'srv'],
      highlight: ['enc'],
      packets: [
        { from: 'enc', to: 'srv', type: 'request', label: 'Path: /bai%201 · Query: ?q=C%2B%2B+co+ban' },
      ],
      metrics: { 'Trong Path': 'Luôn dùng %20', 'Trong Form Query': '+ hoặc %20 (C++ → C%2B%2B)' },
    },
    {
      title: 'Bí mật cực quan trọng: Phần `#Fragment` KHÔNG BAO GIỜ bay lên Server!',
      shortTitle: '7. #Fragment',
      phase: 'solution',
      body: 'Mọi thứ đứng từ dấu `#` trở về sau (như `#reviews`, `#chuong-3`, hay `#/m2-08-url-encoding` ngay trên thanh địa chỉ web khóa học này!) bị trình duyệt **cắt bỏ hoàn toàn trước khi gửi HTTP Request ra mạng**. Server thậm chí không hề biết `#reviews` tồn tại! Trình duyệt giữ lại mảnh đó để sau khi tải xong trang thì tự cuộn tới đúng thẻ `id="reviews"` hoặc giao cho JavaScript SPA điều hướng.',
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng bao giờ viết code Backend cố đọc `#hash`!',
          text: 'Trên Express/Spring Boot/Nginx, `req.url` sẽ không bao giờ chứa `#reviews`. Chỉ JavaScript phía Client (`window.location.hash`) mới đọc được nó!',
        },
      ],
      visibleNodes: ['bar', 'enc', 'js', 'srv'],
      highlight: ['js', 'srv'],
      packets: [
        { from: 'bar', to: 'js', type: 'event', label: 'Giữ #reviews lại ở trình duyệt' },
        { from: 'enc', to: 'srv', type: 'request', label: 'Server chỉ thấy GET /s?q=%C3%A1o' },
      ],
      metrics: { 'Gửi # lên Server?': 'KHÔNG BAO GIỜ ✕', 'Ai đọc được?': 'window.location.hash' },
    },
    {
      title: 'Trong JavaScript: Đừng nhầm `encodeURI()` với `encodeURIComponent()`!',
      shortTitle: '8. Chuẩn JS',
      phase: 'solution',
      body: '`encodeURI()` giữ nguyên các ký tự cấu trúc (`?`, `&`, `=`, `#`, `/`) để mã hóa cả 1 link dài — nên nếu đưa `"H&M"` vào `encodeURI()`, dấu `&` vẫn lọt lưới làm gãy URL! Để mã hóa **giá trị của từng tham số**, phải dùng **`encodeURIComponent()`**, hoặc hiện đại và sạch đẹp nhất là dùng **`new URL()` kết hợp `URLSearchParams`**.',
      callouts: [
        {
          kind: 'good',
          title: 'Best Practice của Senior JS/TS',
          text: 'Luôn dùng `new URL()` + `url.searchParams.set("q", keyword)` — tự động mã hóa chuẩn xác, miễn nhiễm 100% lỗi `&`, `#`, `+`, tiếng Việt và tránh Double Encoding!',
        },
      ],
      visibleNodes: ['bar', 'enc', 'srv'],
      highlight: ['bar', 'enc'],
      packets: [
        { from: 'bar', to: 'enc', type: 'event', label: 'new URLSearchParams({ q: "H&M C#" })' },
        { from: 'enc', to: 'srv', type: 'response', label: 'q=H%26M+C%23 (An toàn 100% ✓)' },
      ],
      metrics: { 'Cấm dùng cho value': 'encodeURI()', 'Khuyên dùng': 'URLSearchParams' },
    },
    {
      title: 'Tóm tắt bài 2.8: Làm chủ trọn vẹn URL từ Client tới Server',
      shortTitle: '9. Tóm tắt 2.8',
      phase: 'recap',
      body: 'Mỗi lần nhìn thấy một đường link dài, bạn giờ đã đọc thấu ngay 6 phần cấu trúc của nó, hiểu chuỗi `%C3%A1o%20d%C3%A0i` thực chất là byte UTF-8 của tiếng Việt, biết chắc chắn `#fragment` nằm yên ở trình duyệt và luôn tạo URL chuẩn bằng `URLSearchParams`!',
      callouts: [
        {
          kind: 'key',
          title: '3 nguyên tắc nhớ suốt sự nghiệp',
          text: '(1) Không bao giờ cộng chuỗi URL bằng tay; (2) `#Fragment` không lên server; (3) Không đặt mật khẩu, OTP hay JWT vào URL Query vì chúng bị lộ trong lịch sử trình duyệt và log server!',
        },
      ],
      visibleNodes: ['bar', 'enc', 'js', 'srv'],
      highlight: ['srv'],
      packets: [{ from: 'enc', to: 'srv', type: 'response', label: 'URL sạch · Chuẩn RFC 3986 ✓' }],
      metrics: { 'Thực hành ngay': 'Gõ tiếng Việt vào HTTP Builder!' },
    },
  ],
  theory: {
    intro:
      'URL (Uniform Resource Locator — định nghĩa trong **RFC 3986**) là địa chỉ phổ quát giúp trình duyệt xác định chính xác máy chủ nào, giao thức nào và tài nguyên nào cần tải trên toàn mạng Internet. Tuy quen thuộc đến mức ta nhìn thấy hàng trăm lần mỗi ngày, chỉ cần hiểu nhầm một chi tiết nhỏ về mã hóa ký tự hay `#fragment` cũng đủ gây ra những lỗi tìm kiếm, lỗi tích hợp API và lỗ hổng bảo mật rất khó chịu.',
    beginnerAnalogy: {
      headline: 'URL giống như một lá thư đặt sách có kẹp sẵn "ghi chú mở trang riêng" của bạn!',
      story:
        'Hãy hình dung địa chỉ `https://thuvien.vn:443/sach/42?ngon_ngu=vi&ban=moi#chuong-3`:\n- **`https://`** = gửi yêu cầu bằng xe bọc thép bảo mật.\n- **`thuvien.vn:443`** = tên tòa nhà thư viện và số cửa quầy (cửa 443).\n- **`/sach/42`** = kệ sách số 42 (**Path** — định danh đúng cuốn sách cần mượn).\n- **`?ngon_ngu=vi&ban=moi`** = tờ phiếu yêu cầu gửi thủ thư: *"Lấy bản tiếng Việt, tái bản mới nhất giúp tôi"* (**Query String**).\n- **`#chuong-3`** = **tờ giấy nhớ kẹp riêng trong túi bạn**: bạn KHÔNG gửi tờ giấy này cho thủ thư! Thủ thư chỉ mang trọn cuốn sách số 42 ra, rồi chính tay bạn lật thẳng tới Chương 3!\n- **Mã hóa `%XX` (`Percent-Encoding`)** = khi tên cuốn sách có dấu tiếng Việt hoặc chữ `"H&M"`, nhân viên bưu điện đổi sang mã quốc tế `%26` để không bị đọc nhầm là tách thành 2 món hàng khác nhau.',
      mapping: [
        {
          realLife: 'Xe bọc thép bảo mật tới đúng tòa nhà & số quầy',
          techConcept: 'Scheme + Host + Port (`https://thuvien.vn:443`)',
          meaning: 'Xác định giao thức, máy chủ đích và cổng TCP/UDP cần kết nối.',
        },
        {
          realLife: 'Kệ sách số 42 (định danh duy nhất món đồ)',
          techConcept: 'Path Parameter (`/sach/42`)',
          meaning: 'Xác định chính xác tài nguyên cụ thể nằm trên máy chủ.',
        },
        {
          realLife: 'Phiếu yêu cầu phụ "bản tiếng Việt, sắp xếp mới nhất"',
          techConcept: 'Query String (`?ngon_ngu=vi&sort=new`)',
          meaning: 'Lọc, tìm kiếm, phân trang hoặc gắn mã đo lường quảng cáo (`utm_source`).',
        },
        {
          realLife: 'Ghi chú riêng "tự mở tới chương 3 sau khi nhận sách"',
          techConcept: 'Fragment (`#chuong-3`)',
          meaning: 'Chỉ trình duyệt dùng (cuộn trang / Hash Router), tuyệt đối không gửi lên Server.',
        },
        {
          realLife: 'Quy đổi chữ "H&M" / tiếng Việt sang mã bưu điện quốc tế',
          techConcept: '`Percent-Encoding` (`H%26M`, `%C3%A1o`)',
          meaning: 'Mã hóa byte UTF-8 dạng `%XX` để không làm gãy cấu trúc HTTP Request Line và URL.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Giải phẫu trọn vẹn 6 thành phần của một URL chuẩn RFC 3986',
        paragraphs: [
          'Mọi đường link trên web đều tuân theo cú pháp chuẩn `scheme://host:port/path?query#fragment`. Hiểu chính xác thành phần nào đi lên mạng, thành phần nào có giá trị mặc định sẽ giúp bạn đọc log Nginx và debug Chrome DevTools cực nhanh:',
        ],
        table: {
          headers: ['Thành phần', 'Ví dụ cụ thể', 'Vai trò', 'Có gửi lên Server?'],
          rows: [
            ['1. Scheme', '`https` (hoặc `http`, `ws`)', 'Chỉ định giao thức truyền tải & cổng mặc định', 'Dùng để chọn giao thức kết nối'],
            ['2. Host', '`api.shopee.vn`', 'Tên miền (phân giải DNS ra IP) hoặc địa chỉ IP', 'Có (trong header `Host` & `SNI`)'],
            ['3. Port', '`:443` (ẩn nếu mặc định)', 'Cổng lắng nghe của dịch vụ (`80` HTTP, `443` HTTPS)', 'Có (dùng để mở kết nối TCP/UDP)'],
            ['4. Path', '`/v1/products/101`', 'Đường dẫn phân cấp định danh tài nguyên', '**Có** (trong HTTP Request Line)'],
            ['5. Query', '`?q=%C3%A1o&page=2`', 'Chuỗi cặp `key=value` để lọc, tìm kiếm, phân trang', '**Có** (trong HTTP Request Line)'],
            ['6. Fragment', '`#reviews`', 'Mỏ neo cuộn trang hoặc route phía Client (SPA)', '**KHÔNG BAO GIỜ ✕** (giữ tại trình duyệt)'],
          ],
        },
      },
      {
        heading: '2. Cơ chế Percent-Encoding: Tiếng Việt có dấu biến thành `%C3%A1o` như thế nào?',
        paragraphs: [
          'Theo RFC 3986, chỉ có **66 ký tự "Unreserved" (không cần mã hóa)** được phép xuất hiện tự do mọi nơi trong URL: chữ cái Latin không dấu `A-Z`, `a-z`, chữ số `0-9` và 4 ký tự `-` `_` `.` `~`.',
          'Còn lại chia làm 2 nhóm bắt buộc phải mã hóa khi dùng làm *dữ liệu*: (1) **Ký tự dành riêng (Reserved)** dùng để dựng cấu trúc URL như `: / ? # [ ] @ ! $ & \' ( ) * + , ; =` và dấu `%`; (2) **Ký tự không thuộc ASCII** như dấu cách, tiếng Việt có dấu (`á`, `ư`, `đ`), tiếng Nhật hay emoji (`🔥`).',
          'Quy trình mã hóa cực kỳ gọn gàng: lấy chuỗi byte **UTF-8** của ký tự đó, rồi biểu diễn mỗi byte thành `%` + 2 chữ số hệ thập lục phân (Hex):',
        ],
        bullets: [
          'Dấu cách (` `) → 1 byte ASCII `0x20` → **`%20`** (hoặc **`+`** trong Query String dạng form).',
          'Dấu `&` → `0x26` → **`%26`** · Dấu `#` → `0x23` → **`%23`** · Dấu `+` → `0x2B` → **`%2B`** · Dấu `%` → `0x25` → **`%25`**.',
          'Chữ **`á`** (tiếng Việt) → trong UTF-8 chiếm 2 byte `0xC3 0xA1` → **`%C3%A1`**. Chữ **`ệ`** chiếm 3 byte UTF-8 `0xE1 0xBB 0x87` → **`%E1%BB%87`**!',
          'Còn với **tên miền có dấu** (IDN — Internationalized Domain Name như `càphê.vn`), trình duyệt không dùng `%XX` mà chuyển đổi bằng chuẩn **Punycode** bắt đầu bằng `xn--` (ví dụ `xn--cph-hla04a.vn`) để tương thích hệ thống DNS cũ!',
        ],
      },
      {
        heading: '3. Cạm bẫy JavaScript kinh điển: `encodeURI` vs `encodeURIComponent` vs `URLSearchParams`',
        paragraphs: [
          'Rất nhiều lập trình viên thấy chữ `encodeURI` có vẻ "đúng chuẩn" nên gọi nó cho giá trị người dùng nhập vào ô tìm kiếm — và tạo ra bug ngay lập tức khi khách tìm thương hiệu `"H&M"`, `"C#"` hoặc `"50% off"`. Lý do là `encodeURI()` cố tình **bỏ qua** các ký tự `? & = # / +` vì nó nghĩ bạn đang đưa vào cả một URL hoàn chỉnh!',
        ],
        code: {
          language: 'javascript',
          caption: 'So sánh 3 cách tạo URL trong JavaScript — Luôn ưu tiên new URL() + URLSearchParams!',
          content: `const keyword = 'H&M áo dài #sale 50%';

// 1. SAI: Cộng chuỗi tay -> gãy ở dấu &, cắt cụt từ dấu # trở đi!
const bad1 = 'https://shop.vn/search?q=' + keyword + '&page=1';
// Server chỉ nhận được q = "H", còn "&M áo dài " bị tách bậy, "#sale 50%&page=1" biến mất!

// 2. VẪN SAI: encodeURI() KHÔNG mã hóa &, #, =, +
const bad2 = encodeURI('https://shop.vn/search?q=' + keyword + '&page=1');
// -> "https://shop.vn/search?q=H&M%20%C3%A1o%20d%C3%A0i%20#sale%2050%25&page=1" (Vẫn gãy & và #!)

// 3. ĐÚNG: encodeURIComponent() mã hóa sạch mọi ký tự cấu trúc cho từng value
const ok = 'https://shop.vn/search?q=' + encodeURIComponent(keyword) + '&page=1';
// -> "https://shop.vn/search?q=H%26M%20%C3%A1o%20d%C3%A0i%20%23sale%2050%25&page=1"

// 4. ĐẸP & AN TOÀN NHẤT (Chuẩn Web API): new URL() + searchParams
const url = new URL('https://shop.vn/search');
url.searchParams.set('q', keyword);
url.searchParams.set('page', '1');
url.toString();
// -> "https://shop.vn/search?q=H%26M+%C3%A1o+d%C3%A0i+%23sale+50%25&page=1"`,
        },
      },
      {
        heading: '4. URL Tuyệt đối vs Tương đối & Path Parameter vs Query Parameter',
        paragraphs: [
          'Ngoài việc mã hóa ký tự, lập trình viên cần phân biệt rõ hai khái niệm hay gây lỗi vỡ ảnh/CSS hoặc thiết kế API lộn xộn:',
        ],
        bullets: [
          '**URL Tuyệt đối (`https://shop.vn/img/a.png`) vs Root-relative (`/img/a.png`) vs Relative (`../img/a.png`):** Dấu `/` ở đầu luôn tính từ gốc domain (`https://shop.vn`). Không có dấu `/` ở đầu (`img/a.png` hoặc `../img/a.png`) sẽ tính tương đối từ thư mục hiện tại — rất dễ vỡ ảnh khi trang được truy cập dưới đường dẫn con như `/blog/2026/bai-1`!',
          '**Path Parameter (`/users/42/orders/99`):** Dùng cho định danh bắt buộc của tài nguyên và quan hệ cha–con rõ ràng. Dễ nhớ, thân thiện SEO và dễ áp dụng cache theo đường dẫn.',
          '**Query Parameter (`/orders?userId=42&status=paid&sort=-createdAt`):** Dùng cho bộ lọc tùy chọn, tìm kiếm, sắp xếp, phân trang. Nếu bỏ trống Query, endpoint vẫn phải hợp lệ và trả về tập mặc định.',
        ],
      },
      {
        heading: '5. Quy tắc bảo mật sống còn: Tuyệt đối KHÔNG đưa thông tin nhạy cảm vào URL!',
        paragraphs: [
          'Ngay cả khi trang web đã bật **HTTPS** (mã hóa toàn bộ Path và Query trên đường truyền mạng), việc truyền mật khẩu, mã OTP, số CMND/CCCD hay `access_token` lên URL (ví dụ `GET /api/me?token=eyJhbG...`) vẫn là một **lỗ hổng bảo mật nghiêm trọng** vì URL bị ghi lại ở khắp mọi nơi dưới dạng văn bản rõ:',
        ],
        bullets: [
          'Nằm nguyên trong **lịch sử trình duyệt (Browser History)** và tự động đồng bộ lên tài khoản trình duyệt.',
          'Bị ghi trọn vẹn vào **Access Log của Nginx, Cloudflare, Load Balancer** và các công cụ phân tích như Google Analytics.',
          'Dễ bị rò rỉ sang website bên thứ ba qua header **`Referer`** khi người dùng bấm vào một đường link ngoài, hoặc khi người dùng chụp ảnh màn hình / copy link gửi qua Zalo!',
          '**Cách đúng:** Luôn đặt thông tin xác thực trong HTTP Header (`Authorization: Bearer ...` hoặc `Cookie` có `HttpOnly; Secure`) và đặt mật khẩu/dữ liệu nhạy cảm trong **Request Body** của `POST`.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Lỗi Double Encoding (`%2520`, `%25C3%25A1`) làm tìm kiếm ra 0 kết quả',
        scenario:
          'Frontend tự gọi `encodeURIComponent("áo dài")` ra `%C3%A1o%20d%C3%A0i`, sau đó lại truyền chuỗi đã mã hóa này vào `axios.get("/search", { params: { q } })` khiến Axios tự mã hóa thêm lần thứ 2!',
        impact:
          'Mỗi dấu `%` bị biến thành `%25` (`%25C3%25A1o%2520d%25C3%25A0i`). Server giải mã 1 lần ra chuỗi vô nghĩa `%C3%A1o%20d%C3%A0i` thay vì `"áo dài"` nên database trả về 0 sản phẩm!',
        mitigation:
          'Thống nhất chỉ mã hóa đúng 1 lần tại lớp dựng URL cuối cùng: nếu đã truyền object vào `axios params` hoặc `URLSearchParams`, hãy đưa **chuỗi gốc chưa mã hóa** (`"áo dài"`).',
      },
      {
        title: 'URL quá dài gây lỗi `414 URI Too Long` ở Nginx / Proxy / CDN',
        scenario:
          'Tính năng xuất báo cáo cho phép chọn 500 đơn hàng rồi gửi `GET /api/orders?ids=ORD001,ORD002,...,ORD500` dài hơn 10.000 ký tự.',
        impact:
          'Dù chuẩn HTTP không quy định giới hạn cứng độ dài URL, thực tế Nginx mặc định giới hạn buffer Request Line ở **8 KB** (CloudFront/IIS/IE cũ còn thấp hơn, khoảng 2 KB–8 KB), dẫn đến request bị chặn ngay ở cổng với mã `414 URI Too Long`.',
        mitigation:
          'Giữ độ dài URL dưới **2.000 ký tự** để tương thích mọi proxy/CDN. Với bộ lọc lớn hoặc danh sách hàng trăm ID, chuyển sang `POST /api/orders/batch-query` và đặt mảng ID vào JSON Body.',
      },
      {
        title: 'Lệch chuẩn giữa `%20` và `+` khi chuyển đổi qua lại giữa Path và Query',
        scenario:
          'Tên file tải lên là `hoa don+thue.pdf` được nhúng vào Path hoặc dùng sai hàm giải mã (`decodeURIComponent` không đổi `+` thành dấu cách!).',
        impact:
          'Trong JavaScript, `decodeURIComponent("ao+dai")` vẫn trả nguyên `"ao+dai"` (có dấu cộng!), trong khi `new URLSearchParams("q=ao+dai").get("q")` trả `"ao dai"`. Ngược lại, đặt `+` trong Path của S3/CDN đôi khi gây nhầm lẫn file không tồn tại (`404`).',
        mitigation:
          'Dùng `URLSearchParams` để đọc/ghi Query String (tự xử lý `+` và `%2B` nhất quán) và luôn dùng `encodeURIComponent` (`%20`) cho từng đoạn trong Path.',
      },
      {
        title: 'Đặt mật khẩu hoặc JWT vào Query String rồi bị lộ qua Logs & Referer',
        scenario:
          'Hệ thống tải hóa đơn tạo link `https://app.vn/invoice?id=99&api_key=sk_live_123456`.',
        impact:
          'Toàn bộ `api_key` bị lưu trần trong log Nginx, lịch sử máy tính văn phòng và rò rỉ ra ngoài khi khách copy link chia sẻ.',
        mitigation:
          'Dùng Cookie phiên / `Authorization` header; nếu bắt buộc tạo link tải file công khai ngắn hạn (như ảnh/PDF từ S3), dùng **Presigned URL có thời hạn sống ngắn (5–15 phút)** và chỉ cấp quyền đọc duy nhất 1 file đó!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Ghép tham số vào URL khi gọi API',
        junior:
          'Cộng chuỗi tay: `"/api/search?q=" + input + "&page=" + page` → chết ngay khi khách gõ `H&M`, `C#`, hoặc `50%`.',
        senior:
          'Luôn dùng `new URL()` và `URLSearchParams` (hoặc truyền object `params` chuẩn cho HTTP client) để tự động mã hóa đúng chuẩn RFC 3986 và tránh Double Encoding.',
      },
      {
        topic: 'Hiểu đường đi của `#fragment` trong ứng dụng Web/SPA',
        junior:
          'Cấu hình route trên Backend Express/Nginx cố lắng nghe `/app#dashboard` hoặc log tìm kiếm sao server không thấy `#token=...`.',
        senior:
          'Nắm chắc `#fragment` bị trình duyệt cắt 100% trước khi gửi ra mạng; chỉ đọc qua `window.location.hash` ở Frontend và hiểu lý do nhiều hệ thống SPA dùng Hash Router khi không cấu hình fallback trên static hosting.',
      },
      {
        topic: 'Thiết kế API tìm kiếm có nhiều tham số lọc lớn',
        junior: 'Nhồi hàng trăm ID lọc và cả cục JSON mã hóa Base64 vào Query String rồi gặp lỗi `414 URI Too Long` trên production.',
        senior:
          'Giữ Query String gọn nhẹ (< 2.000 ký tự) cho các bộ lọc chia sẻ link được; với truy vấn phức tạp/danh sách ID khổng lồ, thiết kế endpoint `POST .../search` nhận JSON trong Body.',
      },
      {
        topic: 'Xử lý bảo mật với URL có chứa mã xác thực',
        junior: 'Truyền `sessionId` hoặc `jwt` trực tiếp trên `?token=...` cho tiện test trên thanh địa chỉ trình duyệt.',
        senior:
          'Tuyệt đối không truyền bí mật lâu dài qua URL Query (vì lộ trong log, History, Referer); dùng `Authorization` header hoặc Cookie `HttpOnly; Secure; SameSite`.',
      },
    ],
    myths: [
      {
        myth: 'Server backend có thể đọc được đoạn `#section` hay `#token=...` sau dấu `#` trong URL.',
        truth:
          'Tuyệt đối KHÔNG! Theo RFC 3986, trình duyệt cắt bỏ hoàn toàn từ dấu `#` trở về sau trước khi gửi HTTP Request. Server không bao giờ nhìn thấy Fragment — chỉ JavaScript chạy trên trình duyệt (`window.location.hash`) mới đọc được.',
      },
      {
        myth: 'Nếu đã bật HTTPS thì đặt mật khẩu hay API key vào URL Query (`?api_key=123`) cũng an toàn y như đặt trong Body.',
        truth:
          'HTTPS chỉ mã hóa URL khi đang bay trên dây mạng! Ngay khi tới máy chủ hoặc ngay trên máy người dùng, URL vẫn bị ghi trần vào lịch sử trình duyệt, log Nginx/CDN, công cụ theo dõi lỗi (Sentry/GA) và dễ bị copy chia sẻ nhầm.',
      },
      {
        myth: 'Trình duyệt hiện `https://vi.wikipedia.org/wiki/Hà_Nội` nghĩa là HTTP đã hỗ trợ gửi thẳng chữ tiếng Việt có dấu trên Request Line.',
        truth:
          'Đó chỉ là lớp hiển thị thân thiện của thanh địa chỉ Chrome/Edge! Nếu bạn mở tab Network (hoặc copy link dán ra Notepad), bạn sẽ thấy gói tin gửi đi thực sự là `/wiki/H%C3%A0_N%E1%BB%99i`.',
      },
      {
        myth: 'Hàm `encodeURI()` và `encodeURIComponent()` trong JavaScript giống hệt nhau, dùng cái nào cũng được.',
        truth:
          'Khác nhau hoàn toàn! `encodeURI()` bỏ qua `&`, `=`, `?`, `#`, `+`, `/` nên KHÔNG BAO GIỜ được dùng để mã hóa giá trị tham số Query; phải dùng `encodeURIComponent()` hoặc tốt nhất là `URLSearchParams`.',
      },
    ],
    references: [
      { label: 'RFC 3986 — Uniform Resource Identifier (URI): Generic Syntax', url: 'https://datatracker.ietf.org/doc/html/rfc3986' },
      { label: 'MDN — URL Web API & URLSearchParams', url: 'https://developer.mozilla.org/en-US/docs/Web/API/URL' },
      { label: 'MDN — encodeURIComponent() vs encodeURI()', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent' },
      { label: 'WHATWG URL Living Standard', url: 'https://url.spec.whatwg.org/' },
    ],
  },
  realWorld: [
    {
      app: 'Link chia sẻ Shopee, VNExpress & Facebook (`?utm_source=...&fbclid=...`)',
      tag: 'Query String thật',
      title: 'Những đuôi tham số dài hàng trăm ký tự sau dấu ? thực sự dùng để làm gì?',
      story:
        'Khi bạn bấm vào một bài báo VNExpress hay sản phẩm Shopee từ Facebook, URL thường dài loằng ngoằng như `?utm_source=facebook&utm_campaign=sale1111&fbclid=IwAR3x9...`. Các tham số Query này không hề làm thay đổi nội dung bài báo — chúng chỉ giúp hệ thống phân tích (Analytics) biết bạn đến từ chiến dịch quảng cáo nào để đo hiệu quả chi phí marketing. Mẹo nhỏ: hầu hết link tin tức có thể xóa sạch từ dấu `?` trở đi để gửi cho bạn bè vừa gọn vừa hạn chế bị theo dõi!',
      takeaway: 'Query String cực mạnh cho phân tích & lọc dữ liệu, nhưng cần thiết kế cẩn thận để không làm phá bộ nhớ đệm CDN (Cache Key fragmentation)!',
    },
    {
      app: 'Trang tuyển dụng (ITViec, TopCV) & Tìm kiếm thương hiệu ("C#", "H&M")',
      tag: 'Lỗi mã hóa kinh điển',
      title: 'Vì sao ứng viên tìm việc "C#" hoặc mua đồ "H&M" là bài kiểm tra QA bắt buộc?',
      story:
        'Trong kiểm thử phần mềm (QA/Tester) tại Việt Nam, bộ test kinh điển cho mọi ô tìm kiếm luôn gồm 4 từ khóa: **`"C#"`** (dính dấu `#` Fragment), **`"H&M"`** (dính dấu `&` tách tham số), **`"C++"`** (dính dấu `+` bị hiểu nhầm thành dấu cách), và **`"áo dài 50%"`** (dính tiếng Việt UTF-8 và dấu `%`). Nếu Frontend không dùng `URLSearchParams`/`encodeURIComponent` hoặc Backend giải mã sai, 4 từ khóa này sẽ lập tức làm lộ bug!',
      takeaway: 'Mỗi khi làm xong tính năng tìm kiếm/lọc, hãy test ngay 4 từ khóa vàng: `C#`, `H&M`, `C++`, và `áo dài 50%`!',
    },
    {
      app: 'Chính trang khóa học Web Communication này (`#/m2-08-url-encoding`)',
      tag: 'Hash Routing thực tế',
      title: 'Tại sao thanh địa chỉ của nhiều ứng dụng web tĩnh lại có dấu `#/` ở giữa?',
      story:
        'Khi triển khai một Single Page Application (React/Vite) lên máy chủ tệp tĩnh đơn giản (như GitHub Pages hoặc mở trực tiếp), nếu bạn chuyển trang sang `/m2-08-url-encoding` rồi bấm F5, server có thể trả về `404 Not Found` vì không có file vật lý nào tên như vậy. Bằng cách đặt route sau dấu **`#`** (`#/m2-08-url-encoding`), khi bạn bấm F5 trình duyệt chỉ gửi `GET /` lên server (vì `#...` không bao giờ gửi lên server!), tải về `index.html` thành công 100% rồi JavaScript tự đọc `window.location.hash` để mở đúng bài 2.8!',
      takeaway: 'Hiểu đúng nguyên lý `#Fragment` không gửi lên server giúp bạn hiểu ngay bản chất của Hash Router trong mọi framework Frontend!',
    },
  ],
  lab: {
    summary:
      'Thử nhập từ khóa tiếng Việt kèm ký tự đặc biệt `"H&M áo dài #sale"` trong **HTTP Builder** phía trên, sau đó chạy trực tiếp mã JavaScript phân tích URL trên Windows PowerShell (`node -e`) và Chrome DevTools Console, cuối cùng kiểm chứng `#Fragment` không gửi lên server bằng `curl.exe -v`!',
    tools: ['HTTP Builder', 'Windows PowerShell', 'Node.js', 'curl.exe', 'Chrome DevTools'],
    steps: [
      {
        title: 'Bước 1: Thử mã hóa "H&M áo dài" trực quan trong HTTP Builder',
        instruction:
          'Trên công cụ **HTTP Builder** ở đầu trang, gõ `H&M áo dài` vào ô **Từ khóa Query** và quan sát dòng URL sau mã hóa: chữ `&` biến thành `%26`, dấu cách thành `%20` (hoặc `+`), chữ `á` thành `%C3%A1`.',
        tip: 'Thử gõ thêm ký tự `#` và `%` để xem chúng biến thành `%23` và `%25`!',
      },
      {
        title: 'Bước 2: Tách trọn vẹn 6 phần của một URL bằng đối tượng new URL() trong DevTools Console',
        instruction:
          'Mở Chrome → nhấn `F12` chuyển sang tab **Console**, dán câu lệnh JavaScript dưới đây và nhấn Enter để tách 6 thành phần và tự động giải mã tiếng Việt + ký tự đặc biệt.',
        command: "const u = new URL('https://api.shop.vn:8443/v1/search?q=H%26M+%C3%A1o+d%C3%A0i&page=2#reviews'); console.log({ scheme: u.protocol, host: u.hostname, port: u.port, path: u.pathname, q: u.searchParams.get('q'), page: u.searchParams.get('page'), fragment: u.hash })",
        expectedOutput: `{
  scheme: 'https:',
  host: 'api.shop.vn',
  port: '8443',
  path: '/v1/search',
  q: 'H&M áo dài',
  page: '2',
  fragment: '#reviews'
}`,
        tip: '`u.searchParams.get("q")` tự động giải mã cả `%26` thành `&`, `+` thành dấu cách và `%C3%A1` thành `á`!',
      },
      {
        title: 'Bước 3: Tự tay thấy sự khác biệt giữa encodeURI (bị bug) và encodeURIComponent',
        instruction:
          'Chạy lệnh `node -e` trên Windows PowerShell (hoặc dán phần trong dấu ngoặc kép vào Console) để so sánh trực tiếp 3 kết quả mã hóa cho từ khóa `"H&M C# 50%"`.',
        command: 'node -e "const k = \'H&M C# 50%\'; console.log(\'encodeURI:\', encodeURI(k)); console.log(\'encodeURIComponent:\', encodeURIComponent(k)); console.log(\'URLSearchParams:\', new URLSearchParams({ q: k }).toString());"',
        expectedOutput: `encodeURI: H&M%20C#%2050%25
encodeURIComponent: H%26M%20C%23%2050%25
URLSearchParams: q=H%26M+C%23+50%25`,
        tip: 'Nhìn dòng 1: `encodeURI` bỏ sót cả `&` lẫn `#`! Dòng 2 và dòng 3 mã hóa sạch sẽ cả `&` (`%26`), `#` (`%23`) và `%` (`%25`).',
      },
      {
        title: 'Bước 4: Kiểm chứng tận mắt bằng curl.exe -v rằng #Fragment KHÔNG gửi lên server!',
        instruction:
          'Chạy `curl.exe -v` kèm đuôi `#phan-nay-khong-bay-len-server` trong Windows PowerShell và nhìn kỹ dòng `> GET ...` gửi đi ra mạng.',
        command: 'curl.exe -v -I "https://example.com/demo?q=ao%20dai#phan-nay-khong-bay-len-server"',
        expectedOutput: `> HEAD /demo?q=ao%20dai HTTP/2
> Host: example.com
> User-Agent: curl/8.x
> Accept: */*`,
        tip: 'Quan sát dòng `> HEAD /demo?q=ao%20dai HTTP/2`: toàn bộ `#phan-nay-khong-bay-len-server` đã bị cắt sạch trước khi gửi ra mạng!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi gọi `encodeURI("H&M")` dấu `&` lại KHÔNG được mã hóa, còn `encodeURIComponent("H&M")` thì lại mã hóa thành `H%26M`?',
      'Nếu người dùng gõ địa chỉ `https://shop.vn/products/42?lang=vi#specs` vào Chrome, chính xác dòng HTTP Request Line mà máy chủ nhận được là gì?',
      'Tại sao chữ tiếng Việt `á` khi Percent-Encoding lại có tới 2 cụm (`%C3%A1`) chứ không phải 1 cụm như dấu cách (`%20`)?',
      'Vì sao ngay cả khi đã bật HTTPS, các chuyên gia bảo mật vẫn cấm tuyệt đối việc truyền `access_token` hay `password` trong URL Query String?',
    ],
  },
  quiz: [
    {
      id: 'm2-08-q1',
      kind: 'single',
      prompt: 'Thành phần nào trong URL `https://shop.vn/item/5?color=red#reviews` **KHÔNG BAO GIỜ** được gửi lên server trong HTTP Request?',
      options: ['/item/5', '?color=red', '#reviews', 'shop.vn'],
      correctIndex: 2,
      explanation:
        'Fragment (`#reviews`) chỉ dùng ở phía trình duyệt (cuộn trang tới phần tử có id tương ứng hoặc SPA routing) và luôn bị trình duyệt cắt bỏ trước khi gửi HTTP Request ra mạng.',
    },
    {
      id: 'm2-08-q2',
      kind: 'single',
      prompt: 'Để mã hóa an toàn một giá trị từ khóa tìm kiếm như `"H&M 50%"` trước khi gắn vào Query String trong JavaScript, ta nên dùng cách nào?',
      options: [
        'encodeURI() hoặc window.escape()',
        'encodeURIComponent()',
        'JSON.stringify() kèm btoa()',
        'decodeURIComponent() kết hợp trim()',
      ],
      correctIndex: 1,
      explanation:
        '`encodeURIComponent()` (hoặc `URLSearchParams`) mã hóa đầy đủ cả các ký tự cấu trúc như `&`, `=`, `?`, `#`, `%` để không làm hỏng URL; còn `encodeURI()` cố tình bỏ qua `&` và `#`.',
    },
    {
      id: 'm2-08-q3',
      kind: 'incident',
      context:
        'Ứng viên gõ từ khóa `"C# developer"` vào ô tìm kiếm của trang tuyển dụng. Code frontend viết: `fetch("/api/jobs?q=" + keyword)`. Kết quả là Backend chỉ nhận được `q = "C"`, còn toàn bộ phần `"# developer"` biến mất hoàn toàn!',
      prompt: 'Nguyên nhân chính xác khiến chữ `# developer` biến mất trên đường tới server là gì?',
      options: [
        'Vì tường lửa ứng dụng WAF tự động cắt bỏ mọi chuỗi đứng sau ký tự `#` do nghi ngờ chèn mã SQL Injection',
        'Do không mã hóa `#` thành `%23`, trình duyệt coi `# developer` là Fragment và cắt bỏ trước khi gửi',
        'Vì chuẩn HTTP/1.1 cấm ký tự dấu cách đứng sau ký tự đặc biệt nên máy chủ tự động ngắt phần cuối chuỗi',
        'Vì cơ sở dữ liệu SQL mặc định coi dấu `#` là ký hiệu chú thích nên bỏ qua toàn bộ từ khóa phía sau nó',
      ],
      correctIndex: 1,
      explanation:
        'Mọi thứ đứng sau dấu `#` chưa mã hóa đều bị trình duyệt coi là Fragment và giữ lại cục bộ. Sửa bằng `new URLSearchParams({ q: keyword })` sẽ biến `C# developer` thành `C%23+developer` và gửi đủ 100% lên server!',
    },
    {
      id: 'm2-08-q4',
      kind: 'single',
      prompt: 'Khi ứng dụng gửi một URL quá dài (ví dụ 20.000 ký tự chứa 1.000 mã sản phẩm trong Query String), Nginx / Proxy thường từ chối bằng mã lỗi nào?',
      options: ['413 Content Too Large', '414 URI Too Long', '400 Bad Request', '422 Unprocessable Content'],
      correctIndex: 1,
      explanation:
        '`414 URI Too Long` thông báo độ dài URL vượt giới hạn cấu hình của web server/proxy (Nginx mặc định là 8 KB). Cách xử lý chuẩn là chuyển sang `POST` và đặt mảng ID vào JSON Body.',
    },
    {
      id: 'm2-08-q5',
      kind: 'single',
      prompt: 'Theo chuẩn Percent-Encoding (RFC 3986), dấu cách và chữ tiếng Việt `á` (UTF-8: `0xC3 0xA1`) được mã hóa thành gì?',
      options: [
        '%20 và %A1%C3',
        '%20 và %C3%A1',
        '%32 và %U00E1',
        '%00%20 và %C3%A1',
      ],
      correctIndex: 1,
      explanation:
        'Mã ASCII thập lục phân của dấu cách (32) là `20` → `%20`; còn chữ `á` chiếm 2 byte UTF-8 là `C3` và `A1` → `%C3%A1`.',
    },
    {
      id: 'm2-08-q6',
      kind: 'incident',
      context:
        'QA báo lỗi: khách tìm từ khóa `"áo dài"` trên web bán hàng ra 0 kết quả dù kho có 200 sản phẩm. Mở Chrome DevTools tab Network thấy request gửi đi là `GET /api/search?q=%25C3%25A1o%2520d%25C3%25A0i`.',
      prompt: 'Lỗi gì đang xảy ra trong code Frontend?',
      options: [
        'Máy chủ Backend cấu hình sai bộ mã ký tự sang ISO-8859-1 nên tự chèn thêm mã `%25` vào chuỗi tiếng Việt',
        'Lỗi Double Encoding: chuỗi đã bị mã hóa 2 lần liên tiếp nên ký tự `%` bị đổi tiếp thành `%25`',
        'Trình duyệt tự động áp dụng nén Gzip cho chuỗi Query String tiếng Việt trước khi gửi request qua HTTPS',
        'Thiếu header `Accept-Charset: utf-8` trong lệnh `fetch()` khiến trình duyệt chuyển sai mã hex tiếng Việt',
      ],
      correctIndex: 1,
      explanation:
        'Dấu hiệu `%25` lặp lại trước mọi mã hex (`%25C3%25A1...`) là triệu chứng nhận diện ngay của **Double Encoding**: lần 1 đổi `á` → `%C3%A1`, lần 2 đổi `%` → `%25`. Chỉ truyền chuỗi gốc `"áo dài"` vào `params` của Axios/URLSearchParams để mã hóa đúng 1 lần!',
    },
  ],
  interview: [
    {
      question: 'Khi nào nên dùng Path Parameter (`/users/42/orders`) và khi nào nên dùng Query Parameter (`/orders?userId=42&status=paid`) trong thiết kế REST API?',
      answer:
        'Dùng **Path Parameter** khi định danh bắt buộc một tài nguyên cụ thể hoặc quan hệ phân cấp cha–con chặt chẽ (bỏ đi sẽ không biết trỏ tới tài nguyên nào, ví dụ `/products/101`). Dùng **Query Parameter** cho các tiêu chí tùy chọn như lọc (`status=paid`), tìm kiếm (`q=iphone`), sắp xếp (`sort=-price`) và phân trang (`page=2&limit=20`).',
    },
    {
      question: 'Tại sao kể cả trên kết nối HTTPS, ta vẫn không được đặt mật khẩu, mã OTP hay JWT vào URL Query String?',
      answer:
        'HTTPS chỉ mã hóa gói tin trên đường truyền mạng. Ngoài đường truyền, URL đầy đủ (bao gồm Query String) bị lưu ở dạng văn bản rõ tại rất nhiều nơi: lịch sử duyệt web của máy tính, Access Log của Nginx/Load Balancer/CDN, hệ thống phân tích (Google Analytics, Sentry), và dễ bị rò rỉ sang domain bên thứ ba qua header `Referer` hoặc khi người dùng chia sẻ ảnh chụp màn hình/link. Thông tin nhạy cảm luôn phải đi qua Header (`Authorization` / Cookie `HttpOnly; Secure`) hoặc `POST` Body.',
    },
    {
      question: 'Phân biệt sự khác nhau giữa `%20` và `+` khi mã hóa dấu cách trong URL, và lưu ý gì khi làm việc với tên miền tiếng Việt (IDN)?',
      answer:
        'Theo RFC 3986, dấu cách chuẩn trong toàn bộ URL (đặc biệt trong **Path**) là `%20`, còn dấu `+` trong Path được hiểu nguyên nghĩa là ký tự dấu cộng. Riêng trong **Query String** theo chuẩn `application/x-www-form-urlencoded` (HTML Form & `URLSearchParams`), dấu cách được phép viết là `+` (còn dấu cộng thật như `C++` phải viết là `%2B`). Đối với tên miền có dấu như `càphê.vn`, trình duyệt không dùng Percent-Encoding mà chuyển đổi sang định dạng **Punycode** (`xn--...`) để hệ thống DNS toàn cầu phân giải được.',
    },
  ],
  deliverable: {
    title: 'Mổ xẻ chuẩn 6 phần của một URL thực tế và sửa lỗi tìm kiếm "C# & H&M"',
    brief:
      'Cho URL: `https://api.shop.vn:8443/v1/search?q=C%23%20%26%20H%26M&page=2#top`. Hãy thực hiện 3 yêu cầu:\n1) Liệt kê đầy đủ 6 thành phần của URL này (Scheme, Host, Port, Path, Query đã giải mã, Fragment).\n2) Viết chính xác dòng HTTP Request Line mà máy chủ `api.shop.vn` thực sự nhận được.\n3) Viết 3 dòng JavaScript chuẩn dùng `new URL()` + `URLSearchParams` để tạo ra URL tìm kiếm an toàn cho từ khóa `"C# & H&M"` ở trang 2.',
    rubric: [
      '35% Tách chính xác đủ 6 phần và giải mã đúng `q = "C# & H&M"`, `page = "2"`',
      '30% Viết đúng HTTP Request Line KHÔNG chứa `#top` và vẫn giữ nguyên phần đã Percent-Encoded',
      '25% Viết đúng đoạn mã JavaScript dùng `new URL()` + `searchParams.set()` (không cộng chuỗi tay, không dùng `encodeURI`)',
      '10% Trình bày rõ ràng, súc tích',
    ],
    sampleSolution:
      '- **1) 6 thành phần của URL:**\n  - Scheme: `https`\n  - Host: `api.shop.vn`\n  - Port: `8443`\n  - Path: `/v1/search`\n  - Query (sau khi giải mã): `q = "C# & H&M"` và `page = "2"`\n  - Fragment: `#top` (chỉ trình duyệt giữ lại để cuộn trang)\n- **2) Dòng Request Line server thực sự nhận được:**\n  - `GET /v1/search?q=C%23%20%26%20H%26M&page=2 HTTP/1.1` (chú ý `#top` bị cắt hoàn toàn và các ký tự vẫn đang ở dạng Percent-Encoded trên dây mạng!)\n- **3) 3 dòng JavaScript chuẩn để tạo URL an toàn:**\n  - `const url = new URL("https://api.shop.vn:8443/v1/search");`\n  - `url.searchParams.set("q", "C# & H&M"); url.searchParams.set("page", "2");`\n  - `url.hash = "top"; // Kết quả: https://api.shop.vn:8443/v1/search?q=C%23+%26+H%26M&page=2#top`',
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Nếu trang web hiện tại đang ở đường dẫn `/blog/2026/bai-1` và trong HTML có thẻ ảnh `<img src="../images/logo.png">`, trình duyệt sẽ phân giải thành đường dẫn tuyệt đối nào? Làm sao tránh lỗi vỡ ảnh kiểu này khi làm web hiện đại?',
      expectedPoints:
        'Thư mục hiện tại của `/blog/2026/bai-1` là `/blog/2026/`. Ký hiệu `..` lùi lên 1 cấp thành `/blog/`, ghép `images/logo.png` ra **`/blog/images/logo.png`**. Để tránh lỗi vỡ ảnh/CSS khi đổi độ sâu URL, luôn dùng đường dẫn tuyệt đối từ gốc (root-relative `/images/logo.png`) hoặc import tài nguyên qua bundler (Vite/Webpack) thay vì viết đường dẫn tương đối `../`.',
    },
    {
      role: 'Security Lead',
      question:
        'Kẻ tấn công gửi request `GET /files/%2e%2e%2f%2e%2e%2fetc%2fpasswd` (Path Traversal dùng URL Encoding) tới API đọc file của bạn. Lỗ hổng này nguy hiểm thế nào và bạn phòng thủ ở Backend ra sao?',
      expectedPoints:
        '`%2e%2e%2f` giải mã ra `../`, tạo thành `../../etc/passwd` để vượt thoát khỏi thư mục cho phép đọc trộm file cấu hình/mật khẩu trên server (Path Traversal). Phòng thủ chuẩn: (1) Không bao giờ nối trực tiếp tên file người dùng gửi vào `fs.readFile`; (2) Dùng `path.basename()` hoặc kiểm tra `path.resolve(baseDir, userPath).startsWith(baseDir + path.sep)` SAU KHI đã giải mã URL hoàn toàn; (3) Tốt nhất là ánh xạ bằng ID/UUID trong database thay vì dùng tên file từ URL.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Tại sao các tham số theo dõi marketing như `?fbclid=IwAR...` hay `?utm_source=facebook` lại có thể bất ngờ làm giảm mạnh tỷ lệ trúng bộ nhớ đệm (Cache Hit Rate) của CDN và làm tăng vọt tải lên Origin Server?',
      expectedPoints:
        'Mặc định nhiều CDN dùng **toàn bộ URL (bao gồm cả Query String)** làm Cache Key. Vì mỗi người bấm từ Facebook lại có một mã `fbclid` khác nhau hoàn toàn, CDN tưởng đó là hàng trăm nghìn trang khác nhau → Cache Miss liên tục và dồn toàn bộ request thẳng về Origin Server! Giải pháp SRE: cấu hình CDN **bỏ qua (Ignore / Strip)** các tham số theo dõi (`fbclid`, `gclid`, `utm_*`) khỏi Cache Key, chỉ giữ lại các Query thực sự làm thay đổi nội dung (như `page`, `sort`).',
    },
  ],
};

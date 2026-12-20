async function main() {
  const url = 'https://jsonplaceholder.typicode.com/todos/1';
  const res = await fetch(url);
  console.log('Trạng thái HTTP:', res.status);
  const data = await res.json();
  console.log('Dữ liệu nhận được:', data);
  console.log('Chuỗi JSON:', JSON.stringify(data));
}

main().catch((err) => {
  console.error('Lỗi gọi mạng:', err.message);
  process.exit(1);
});

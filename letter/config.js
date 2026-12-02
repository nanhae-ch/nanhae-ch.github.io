// API 서버 주소. 이 PC에서 시험할 때는 localhost, 배포하면 VPS.
window.LETTERS_API = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? 'http://localhost:8110'
  : 'https://letters-api.1novel.site';

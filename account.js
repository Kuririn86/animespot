// 验证邮箱、设置新密码。邮件链接会把结果放在地址的 # 后面
(function () {
  var API = 'https://pypqwrdokobjuvvcexib.supabase.co/auth/v1/';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB5cHF3cmRva29ianV2dmNleGliIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MzAzNDUsImV4cCI6MjExMjEwNjM0NX0._qXVZ7j1wtbOAHdRSXTHu7HwApZ0fM5OybH3Xd1Pudo'; // 公开钥匙，和 App 里的一样；能做什么由数据库规则决定
  var say = JSON.parse(document.getElementById('say').textContent);
  var h1 = document.querySelector('.acct h1'), p = document.querySelector('.acct .tell'), form = document.querySelector('.acct form');
  var bad = form.querySelector('.bad'), button = form.querySelector('button'), one = form.pw1, two = form.pw2;
  var raw = location.hash, got = new URLSearchParams(raw.slice(1)), query = new URLSearchParams(location.search);
  var token = got.get('access_token'), type = got.get('type');

  function show(k) { h1.textContent = say[k + '_h']; p.textContent = say[k + '_p']; form.hidden = k !== 'new'; document.title = say[k + '_h'] + ' | AnimeSpot'; }
  function call(path, method, body) {
    return fetch(API + path, { method: method, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  }
  // 这个网页不需要一直登录着，用完就退出
  function leave() { var t = token; if (t) call('logout?scope=local', 'POST').catch(function () {}); token = null; }

  // 登录信息不留在地址栏和浏览记录里
  if (raw || location.search) history.replaceState(null, '', location.pathname);

  if (got.get('error') || query.get('error')) show('old');
  else if (token && type === 'recovery') {
    show('new');
    // 换语言时把链接信息带过去，不用重新收邮件
    document.querySelectorAll('.lang a').forEach(function (a) { a.href += raw; });
  } else if (token) { show('ok'); leave(); }
  else show('none');

  document.getElementById('show').addEventListener('change', function () { one.type = two.type = this.checked ? 'text' : 'password'; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (button.disabled) return;
    var wrong = one.value.length < 6 ? ['short', one] : one.value !== two.value ? ['diff', two] : null;
    bad.textContent = wrong ? say[wrong[0]] : '';
    if (wrong) { wrong[1].focus(); return; }
    button.disabled = true; button.textContent = say.busy;
    call('user', 'PUT', { password: one.value }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) { one.value = two.value = ''; show('done'); leave(); h1.focus(); document.querySelectorAll('.lang a').forEach(function (a) { a.hash = ''; }); return; }
        if (r.status === 401 || r.status === 403) { show('old'); h1.focus(); return; }
        bad.textContent = say[r.status === 429 ? 'many' : j.error_code === 'same_password' ? 'same' : j.error_code === 'weak_password' ? 'weak' : 'net'];
      });
    }).catch(function () { bad.textContent = say.net; }).then(function () { button.disabled = false; button.textContent = say.save; });
  });
})();

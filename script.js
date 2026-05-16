/* ============================================================
   ROBLOX LUCKY SPIN — script.js
   Barcha xatolar to'g'rilangan va optimallashtirilgan versiya
   ============================================================ */

const GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com' // O'zingiznikiga almashtiring

/* ----------------------------------------------------------
   1. REWARDS
---------------------------------------------------------- */
const REWARDS = [
  { name: 'Flying Carpet', desc: 'A magical ride reward for your Roblox adventure.', imageId: 'img-flying-carpet', imageUrl: 'https://img.icons8.com/fluency/200/magic-carpet.png', color: '#6d28d9', labelColor: '#ffffff', weight: 20, hClass: 'carpet', rarity: null },
  { name: '2x Cash', desc: 'You unlocked a double cash bonus.', imageId: 'img-2x-cash', imageUrl: 'https://img.icons8.com/fluency/200/money-bag.png', color: '#065f46', labelColor: '#6ee7b7', weight: 25, hClass: 'cash', rarity: null },
  { name: 'Nothing', desc: 'No reward this time. Try again!', imageId: 'img-nothing', imageUrl: 'https://img.icons8.com/fluency/200/sad-but-relieved-face.png', color: '#1f2937', labelColor: '#9ca3af', weight: 30, hClass: 'nothing', rarity: null },
  { name: 'Robux 250', desc: 'A premium Roblox currency-style reward.', imageId: 'img-robux', imageUrl: 'https://img.icons8.com/fluency/200/diamond.png', color: '#0369a1', labelColor: '#bae6fd', weight: 15, hClass: 'robux', rarity: null },
  { name: 'Headless Horseman', desc: 'A rare spooky legendary-style prize.', imageId: 'img-headless', imageUrl: 'https://img.icons8.com/fluency/200/skull.png', color: '#581c87', labelColor: '#f0abfc', weight: 7, hClass: 'headless', rarity: 'rare' },
  { name: 'Admin Panel', desc: 'An ultra-rare powerful admin-style reward.', imageId: 'img-admin', imageUrl: 'https://img.icons8.com/fluency/200/lightning-bolt.png', color: '#78350f', labelColor: '#fde68a', weight: 3, hClass: 'admin', rarity: 'ultra' },
]

const SEG_DEG = 360 / REWARDS.length

/* ----------------------------------------------------------
   2. DOM
---------------------------------------------------------- */
const canvas = document.getElementById('wheelCanvas')
const ctx = canvas.getContext('2d')
const wheelOuter = document.getElementById('wheelOuter')
const spinBtn = document.getElementById('spinBtn')
const statusText = document.getElementById('statusText')
const cooldownWrap = document.getElementById('cooldownWrap')
const cooldownBar = document.getElementById('cooldownBar')
const cooldownLabel = document.getElementById('cooldownLabel')
const historyList = document.getElementById('historyList')
const spinsLeftEl = document.getElementById('spinsLeft')
const spinsBarEl = document.getElementById('spinsBar')
const headerRight = document.getElementById('headerRight')

const modalOverlay = document.getElementById('modalOverlay')
const rewardModal = document.getElementById('rewardModal')
const modalClose = document.getElementById('modalClose')
const closeBtn = document.getElementById('closeBtn')
const claimBtn = document.getElementById('claimBtn')
const modalPrizeImg = document.getElementById('modalPrizeImg')
const modalBadgeWrap = document.getElementById('modalBadgeWrap')
const modalPrize = document.getElementById('modalPrize')
const modalDesc = document.getElementById('modalDesc')
const modalConfetti = document.getElementById('modalConfetti')

const limitOverlay = document.getElementById('limitOverlay')
const limitClose = document.getElementById('limitClose')

const registerOverlay = document.getElementById('registerOverlay')
const registerClose = document.getElementById('registerClose')
const registerSubmit = document.getElementById('registerSubmit')
const registerBtnText = document.getElementById('registerBtnText')
const registerSuccess = document.getElementById('registerSuccess')
const registerSuccessMsg = document.getElementById('registerSuccessMsg')
const registerSuccessClose = document.getElementById('registerSuccessClose')
const switchToLogin = document.getElementById('switchToLogin')

const loginOverlay = document.getElementById('loginOverlay')
const loginClose = document.getElementById('loginClose')
const loginSubmit = document.getElementById('loginSubmit')
const loginBtnText = document.getElementById('loginBtnText')
const switchToRegister = document.getElementById('switchToRegister')

const googleSuccessOverlay = document.getElementById('googleSuccessOverlay')
const googleSuccessClose = document.getElementById('googleSuccessClose')
const googleSuccessStart = document.getElementById('googleSuccessStart')

/* ----------------------------------------------------------
   3. SPIN STATE
---------------------------------------------------------- */
let currentAngle = 0
let isSpinning = false
let cooldownTimer = null

/* ----------------------------------------------------------
   4. DAILY LIMIT
---------------------------------------------------------- */
const DAILY_LIMIT = 10000
const LS_DATE = 'rblxSpinDate'
const LS_COUNT = 'rblxSpinCount'

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function loadSpins() {
  if (localStorage.getItem(LS_DATE) !== todayStr()) {
    localStorage.setItem(LS_DATE, todayStr())
    localStorage.setItem(LS_COUNT, '0')
    return 0
  }
  return parseInt(localStorage.getItem(LS_COUNT) || '0', 10)
}

function saveSpins(n) {
  localStorage.setItem(LS_COUNT, String(n))
}

function spinsLeft() {
  return Math.max(0, DAILY_LIMIT - loadSpins())
}

function updateSpinsUI() {
  const left = spinsLeft()
  spinsLeftEl.textContent = left
  spinsBarEl.style.width = `${(left / DAILY_LIMIT) * 100}%`
  if (left === 0) {
    spinBtn.disabled = true
    spinsLeftEl.style.color = '#ff4757'
    setStatus('No spins remaining today', '#ff4757')
  } else {
    spinsLeftEl.style.color = ''
  }
}

/* ----------------------------------------------------------
   5. AUTH
---------------------------------------------------------- */
function getUsers() {
  try { return JSON.parse(localStorage.getItem('rblxUsers') || '[]') } catch { return [] }
}
function saveUsers(a) {
  localStorage.setItem('rblxUsers', JSON.stringify(a))
}
function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem('rblxSession') || 'null') } catch { return null }
}
function setCurrentUser(u) {
  localStorage.setItem('rblxSession', JSON.stringify(u))
}
function clearUser() {
  localStorage.removeItem('rblxSession')
}
function avUrl(n) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(n)}&background=6d28d9&color=fff&size=80&bold=true`
}

function renderHeader() {
  const u = getCurrentUser()
  if (u) {
    const badge = u.provider === 'google' ? `<span class="user-chip-badge">Google</span>` : ''
    headerRight.innerHTML = `
      <div class="user-chip">
        <img class="user-chip-avatar" src="${u.picture || avUrl(u.username)}" alt=""
             onerror="this.src='${avUrl(u.username)}'"/>
        <span class="user-chip-name">${u.username}</span>${badge}
      </div>
      <button class="btn-logout" id="btnLogout">Logout</button>`
    document.getElementById('btnLogout').onclick = () => { clearUser(); renderHeader() }
  } else {
    headerRight.innerHTML = `
      <button class="btn-outline" id="btnOpenLogin">Sign In</button>
      <button class="btn-gold"    id="btnOpenRegister">Register</button>`
    document.getElementById('btnOpenLogin').onclick = () => openAuth('login')
    document.getElementById('btnOpenRegister').onclick = () => openAuth('register')
  }
}

function openAuth(w) {
  if (w === 'register') { clearRegForm(); registerOverlay.classList.add('open') }
  else { clearLogForm(); loginOverlay.classList.add('open') }
}
function closeAuth(el) { el.classList.remove('open') }

/* ----------------------------------------------------------
   6. GOOGLE OAUTH
---------------------------------------------------------- */
function handleGoogleCredential(resp) {
  const p = JSON.parse(atob(resp.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
  const user = {
    provider: 'google',
    googleId: p.sub,
    email: p.email,
    picture: p.picture,
    username: p.given_name || p.name.split(' ')[0]
  }
  closeAuth(registerOverlay)
  closeAuth(loginOverlay)
  setCurrentUser(user)
  showGoogleSuccess(user)
}

function showGoogleSuccess(u) {
  document.getElementById('googleAvatarLarge').src = u.picture || avUrl(u.username)
  document.getElementById('googleSuccessTitle').textContent = `Welcome, ${u.username}! 🎮`
  document.getElementById('googleSuccessSubtitle').textContent = 'Successfully signed in with Google'
  document.getElementById('gp-name').textContent = u.username
  document.getElementById('gp-email').textContent = u.email
  document.getElementById('gp-id').textContent = u.googleId
  googleSuccessOverlay.classList.add('open')
}

function initGoogleBtns() {
  if (typeof google === 'undefined') { renderFallbackGoogleBtns(); return }
  google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleGoogleCredential, auto_select: false })
  const cfg = { theme: 'outline', size: 'large', shape: 'rectangular', width: 380, text: 'continue_with', logo_alignment: 'center' }
  google.accounts.id.renderButton(document.getElementById('googleRegisterBtn'), cfg)
  google.accounts.id.renderButton(document.getElementById('googleLoginBtn'), { ...cfg, text: 'signin_with' })
}
window.onGoogleLibraryLoad = initGoogleBtns

function renderFallbackGoogleBtns() {
  [['googleRegisterBtn', 'Continue with Google'], ['googleLoginBtn', 'Sign in with Google']].forEach(([id, label]) => {
    const w = document.getElementById(id); if (!w) return
    const b = document.createElement('button')
    b.className = 'google-btn-custom'
    b.innerHTML = `<span class="google-icon"></span><span>${label}</span>`
    b.onclick = simulateGoogle
    w.appendChild(b)
  })
}

function simulateGoogle() {
  const mock = {
    provider: 'google', googleId: 'demo_' + Date.now(), email: 'demo@gmail.com',
    picture: 'https://ui-avatars.com/api/?name=Demo+Player&background=4285f4&color=fff&size=80&bold=true', username: 'DemoPlayer'
  }
  closeAuth(registerOverlay)
  closeAuth(loginOverlay)
  setCurrentUser(mock)
  showGoogleSuccess(mock)
  renderHeader()
}

googleSuccessClose.onclick = () => { googleSuccessOverlay.classList.remove('open'); renderHeader() }
googleSuccessStart.onclick = () => { googleSuccessOverlay.classList.remove('open'); renderHeader() }
googleSuccessOverlay.onclick = e => { if (e.target === googleSuccessOverlay) { googleSuccessOverlay.classList.remove('open'); renderHeader() } }

/* ----------------------------------------------------------
   7. EMAIL REGISTER
---------------------------------------------------------- */
function clearRegForm() {
  ['reg-username', 'reg-email', 'reg-password', 'reg-confirm'].forEach(id => { const e = document.getElementById(id); if (e) { e.value = ''; e.classList.remove('error') } })
  const cb = document.getElementById('reg-terms'); if (cb) cb.checked = false;
  ['err-reg-username', 'err-reg-email', 'err-reg-password', 'err-reg-confirm', 'err-reg-terms']
    .forEach(id => { const e = document.getElementById(id); if (e) e.textContent = '' })
  registerSuccess.style.display = 'none'
  document.getElementById('registerForm').style.display = ''
}

function validateReg() {
  let ok = true
  const u = document.getElementById('reg-username').value.trim()
  const e = document.getElementById('reg-email').value.trim()
  const p = document.getElementById('reg-password').value
  const c = document.getElementById('reg-confirm').value
  const t = document.getElementById('reg-terms').checked
  const err = (eid, msg, iid) => { document.getElementById(eid).textContent = msg; if (iid) document.getElementById(iid).classList.toggle('error', !!msg); if (msg) ok = false }

  if (!u) err('err-reg-username', 'Username required.', 'reg-username')
  else if (u.length < 3) err('err-reg-username', 'Min 3 chars.', 'reg-username')
  else { const taken = getUsers().some(x => x.username?.toLowerCase() === u.toLowerCase()); err('err-reg-username', taken ? 'Username taken.' : '', 'reg-username') }

  const eok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
  if (!e) err('err-reg-email', 'Email required.', 'reg-email')
  else if (!eok) err('err-reg-email', 'Invalid email.', 'reg-email')
  else { const taken = getUsers().some(x => x.email?.toLowerCase() === e.toLowerCase()); err('err-reg-email', taken ? 'Email already registered.' : '', 'reg-email') }

  if (!p) err('err-reg-password', 'Password required.', 'reg-password')
  else if (p.length < 6) err('err-reg-password', 'Min 6 chars.', 'reg-password')
  else err('err-reg-password', '', 'reg-password')

  if (!c) err('err-reg-confirm', 'Confirm required.', 'reg-confirm')
  else if (c !== p) err('err-reg-confirm', 'Passwords mismatch.', 'reg-confirm')
  else err('err-reg-confirm', '', 'reg-confirm')

  document.getElementById('err-reg-terms').textContent = t ? '' : 'Accept terms.'; if (!t) ok = false
  return ok
}

registerSubmit.onclick = () => {
  if (!validateReg()) return
  registerBtnText.innerHTML = '<span class="btn-spinner"></span> Creating...'
  registerSubmit.disabled = true
  setTimeout(() => {
    const u = document.getElementById('reg-username').value.trim()
    const e = document.getElementById('reg-email').value.trim()
    const p = document.getElementById('reg-password').value
    const encodedPassword = btoa(p)

    const nu = { id: Date.now(), username: u, email: e, password: encodedPassword, provider: 'email', createdAt: new Date().toISOString() }
    const arr = getUsers(); arr.push(nu); saveUsers(arr)

    setCurrentUser({ id: nu.id, username: u, email: e, provider: 'email' })

    registerBtnText.textContent = 'Create Account'; registerSubmit.disabled = false
    document.getElementById('registerForm').style.display = 'none'
    registerSuccessMsg.textContent = `Welcome, ${u}! Your account is ready.`
    registerSuccess.style.display = 'block'
    renderHeader()
  }, 1200)
}

registerSuccessClose.onclick = () => closeAuth(registerOverlay)
registerClose.onclick = () => closeAuth(registerOverlay)
registerOverlay.onclick = e => { if (e.target === registerOverlay) closeAuth(registerOverlay) }
switchToLogin.onclick = e => { e.preventDefault(); closeAuth(registerOverlay); openAuth('login') }

/* ----------------------------------------------------------
   8. EMAIL LOGIN
---------------------------------------------------------- */
function clearLogForm() {
  ['login-email', 'login-password'].forEach(id => { const e = document.getElementById(id); if (e) { e.value = ''; e.classList.remove('error') } });
  ['err-login-email', 'err-login-password', 'err-login-general'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = '' })
}

loginSubmit.onclick = () => {
  document.getElementById('err-login-general').textContent = ''
  const em = document.getElementById('login-email').value.trim()
  const pw = document.getElementById('login-password').value
  let ok = true
  if (!em) { document.getElementById('err-login-email').textContent = 'Email required.'; document.getElementById('login-email').classList.add('error'); ok = false }
  if (!pw) { document.getElementById('err-login-password').textContent = 'Password required.'; document.getElementById('login-password').classList.add('error'); ok = false }
  if (!ok) return

  loginBtnText.innerHTML = '<span class="btn-spinner"></span> Signing in...'
  loginSubmit.disabled = true

  setTimeout(() => {
    const encodedInputPassword = btoa(pw)
    const found = getUsers().find(u => u.email?.toLowerCase() === em.toLowerCase() && u.password === encodedInputPassword)

    loginBtnText.textContent = 'Sign In'; loginSubmit.disabled = false
    if (!found) {
      document.getElementById('err-login-general').textContent = 'Incorrect email or password.'
      document.getElementById('login-email').classList.add('error')
      document.getElementById('login-password').classList.add('error')
      return
    }
    setCurrentUser({ id: found.id, username: found.username, email: found.email, provider: 'email' })
    closeAuth(loginOverlay); renderHeader()
  }, 1000)
}

loginClose.onclick = () => closeAuth(loginOverlay)
loginOverlay.onclick = e => { if (e.target === loginOverlay) closeAuth(loginOverlay) }
switchToRegister.onclick = e => { e.preventDefault(); closeAuth(loginOverlay); openAuth('register') }

document.getElementById('toggleRegPw').onclick = () => { const i = document.getElementById('reg-password'); i.type = i.type === 'password' ? 'text' : 'password' }
document.getElementById('toggleLoginPw').onclick = () => { const i = document.getElementById('login-password'); i.type = i.type === 'password' ? 'text' : 'password' }

document.getElementById('btnOpenRegister').onclick = () => openAuth('register')
document.getElementById('btnOpenLogin').onclick = () => openAuth('login')

/* ----------------------------------------------------------
   9. PRIZE IMAGES 
---------------------------------------------------------- */
const prizeImages = {}

function loadPrizeImages() {
  return Promise.all(REWARDS.map(r => new Promise(res => {
    let el = document.getElementById(r.imageId)
    if (!el) { el = new Image(); el.crossOrigin = 'anonymous'; el.src = r.imageUrl }
    if (el.complete && el.naturalWidth > 0) { prizeImages[r.imageId] = el; res() }
    else {
      el.onload = () => { prizeImages[r.imageId] = el; res() }
      el.onerror = () => { prizeImages[r.imageId] = null; res() }
      if (!el.src || el.src === 'about:blank') { el.crossOrigin = 'anonymous'; el.src = r.imageUrl }
    }
  })))
}

/* ----------------------------------------------------------
   10. CANVAS SETUP - XATOLAR TO'G'RILANDI
---------------------------------------------------------- */
let S = 380 // Standart o'lcham

function setupCanvas() {
  // 1-xato yechimi: Ota elementdan aniq o'lchamni olamiz
  let width = wheelOuter.clientWidth || wheelOuter.offsetWidth
  S = (width > 0) ? width : 380

  const dpr = Math.min(window.devicePixelRatio || 1, 2)

  canvas.width = Math.round(S * dpr)
  canvas.height = Math.round(S * dpr)

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  // 2-xato yechimi: Canvas halqa tagida qolib ketmasligi uchun z-index va position berildi
  canvas.style.position = 'relative'
  canvas.style.zIndex = '5'

  wheelOuter.style.width = S + 'px'
  wheelOuter.style.height = S + 'px'
}

/* ----------------------------------------------------------
   11. DRAW WHEEL
---------------------------------------------------------- */
function drawWheel(rotDeg) {
  if (S <= 0) return

  const cx = S / 2, cy = S / 2
  const R = cx - 6

  ctx.clearRect(0, 0, S, S)

  const rotRad = (rotDeg - 90) * (Math.PI / 180)

  REWARDS.forEach((reward, i) => {
    const startRad = rotRad + i * SEG_DEG * (Math.PI / 180)
    const endRad = rotRad + (i + 1) * SEG_DEG * (Math.PI / 180)
    const midRad = (startRad + endRad) / 2

    /* --- Segment fill --- */
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, R, startRad, endRad)
    ctx.closePath()

    const grad = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R)
    grad.addColorStop(0, colorAdd(reward.color, 50))
    grad.addColorStop(1, reward.color)
    ctx.fillStyle = grad
    ctx.fill()

    /* --- Border --- */
    ctx.lineWidth = 2.5
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.stroke()

    /* --- Shimmer for rare/ultra --- */
    if (reward.rarity) {
      ctx.save()
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, startRad, endRad); ctx.closePath()
      ctx.globalAlpha = 0.22
      const sx = cx + Math.cos(midRad) * R * 0.55, sy = cy + Math.sin(midRad) * R * 0.55
      const sh = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * 0.44)
      sh.addColorStop(0, '#fff'); sh.addColorStop(1, 'transparent')
      ctx.fillStyle = sh; ctx.fill(); ctx.restore()
    }

    /* --- Prize image --- */
    const imgObj = prizeImages[reward.imageId]
    const imgDist = R * 0.66
    const imgCx = cx + Math.cos(midRad) * imgDist
    const imgCy = cy + Math.sin(midRad) * imgDist
    const half = R * 0.22

    ctx.save()
    ctx.translate(imgCx, imgCy)
    ctx.rotate(midRad + Math.PI / 2)

    if (imgObj && imgObj.complete && imgObj.naturalWidth > 0) {
      rrect(ctx, -half, -half * 1.1, half * 2, half * 2, half * 0.28)
      ctx.clip()
      ctx.drawImage(imgObj, -half, -half * 1.1, half * 2, half * 2)
    } else {
      const efs = Math.max(14, Math.round(half * 1.4))
      ctx.font = `${efs}px serif`
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      const fallbacks = ['🪄', '💰', '💨', '💎', '💀', '⚡']
      ctx.fillText(fallbacks[i] || '🎁', 0, 0)
    }
    ctx.restore()

    /* --- Name label --- */
    const labelDist = R * 0.40
    const lx = cx + Math.cos(midRad) * labelDist
    const ly = cy + Math.sin(midRad) * labelDist
    const fs = Math.max(9, Math.round(S * 0.038))

    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(midRad + Math.PI / 2)
    ctx.font = `900 ${fs}px 'Nunito','Arial Black',sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = reward.labelColor
    ctx.shadowColor = 'rgba(0,0,0,0.95)'
    ctx.shadowBlur = 7
    ctx.shadowOffsetX = 1
    ctx.shadowOffsetY = 1

    const words = reward.name.split(' ')
    if (words.length >= 2) {
      const mid = Math.ceil(words.length / 2)
      const r1 = words.slice(0, mid).join(' ')
      const r2 = words.slice(mid).join(' ')
      ctx.fillText(r1, 0, 0)
      ctx.fillText(r2, 0, fs * 1.3)
    } else {
      ctx.fillText(reward.name, 0, 0)
    }
    ctx.restore()
  })

  /* --- Outer ring --- */
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.stroke()

  /* --- Hub --- */
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.14, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(7,8,15,0.95)'; ctx.fill()
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(251,191,36,0.55)'; ctx.stroke()
}

function rrect(c, x, y, w, h, r) {
  c.beginPath()
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r)
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r)
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath()
}

function colorAdd(hex, amt) {
  const n = parseInt(hex.replace('#', ''), 16)
  return `rgb(${Math.min(255, (n >> 16) + amt)},${Math.min(255, ((n >> 8) & 0xff) + amt)},${Math.min(255, (n & 0xff) + amt)})`
}

/* ----------------------------------------------------------
   12. WEIGHTED RANDOM
---------------------------------------------------------- */
function pickWinner() {
  const tot = REWARDS.reduce((s, r) => s + r.weight, 0)
  let rnd = Math.random() * tot
  for (let i = 0; i < REWARDS.length; i++) { rnd -= REWARDS[i].weight; if (rnd <= 0) return i }
  return REWARDS.length - 1
}

/* ----------------------------------------------------------
   13. SPIN - SO'ROV BO'YICHA YANGILANDI
---------------------------------------------------------- */
function spin() {
  if (isSpinning) return

  // 1-YANGILIK: Foydalanuvchi tizimga kirmagan bo'lsa darhol Register oynasini ochamiz
  const user = getCurrentUser()
  if (!user) {
    openAuth('register') // Yoki 'login' oynasini ochishingiz mumkin
    return
  }

  const used = loadSpins()
  if (used >= DAILY_LIMIT) { limitOverlay.classList.add('open'); return }

  isSpinning = true; spinBtn.disabled = true; setStatus('Spinning...', '#fbbf24')

  const wi = pickWinner()
  const w = REWARDS[wi]
  const segMid = wi * SEG_DEG + SEG_DEG / 2
  const extra = (360 - segMid) % 360
  const turns = (6 + Math.floor(Math.random() * 4)) * 360
  const target = currentAngle + turns + extra
  const dur = 5500 + Math.random() * 1500
  const start = currentAngle
  const t0 = performance.now()

  function easeOut(t) { return 1 - Math.pow(1 - t, 5) }

  function frame(now) {
    const p = Math.min((now - t0) / dur, 1)
    currentAngle = start + (target - start) * easeOut(p)
    drawWheel(currentAngle)
    if (p < 1) { requestAnimationFrame(frame) }
    else {
      currentAngle = currentAngle % 360; drawWheel(currentAngle)
      saveSpins(used + 1); updateSpinsUI(); onSpinEnd(w)
    }
  }
  requestAnimationFrame(frame)
}

function onSpinEnd(w) {
  setStatus(`You won: ${w.name}!`, w.rarity === 'ultra' ? '#fbbf24' : '#00c8ff')
  setTimeout(() => { openModal(w); addHistory(w); startCooldown(5) }, 600)
}

/* ----------------------------------------------------------
   14. COOLDOWN
---------------------------------------------------------- */
function startCooldown(sec) {
  let rem = sec
  cooldownWrap.style.display = 'flex'; cooldownBar.style.width = '100%'; cooldownLabel.textContent = `${rem}s`
  clearInterval(cooldownTimer)
  cooldownTimer = setInterval(() => {
    rem--
    cooldownBar.style.width = `${(rem / sec) * 100}%`; cooldownLabel.textContent = `${rem}s`
    if (rem <= 0) {
      clearInterval(cooldownTimer); cooldownWrap.style.display = 'none'; isSpinning = false
      if (spinsLeft() > 0) { spinBtn.disabled = false; setStatus('Ready to spin', '#00c8ff') }
      else setStatus('No spins remaining today', '#ff4757')
    }
  }, 1000)
}

/* ----------------------------------------------------------
   15. REWARD MODAL
---------------------------------------------------------- */
function openModal(r) {
  rewardModal.classList.remove('rare-glow', 'ultra-glow')
  if (r.rarity === 'rare') rewardModal.classList.add('rare-glow')
  if (r.rarity === 'ultra') rewardModal.classList.add('ultra-glow')

  modalPrizeImg.innerHTML = ''; modalPrizeImg.style.fontSize = ''
  const img = prizeImages[r.imageId]
  if (img && img.complete && img.naturalWidth > 0) {
    const el = document.createElement('img'); el.src = img.src; el.alt = r.name
    modalPrizeImg.appendChild(el)
  } else { modalPrizeImg.style.fontSize = '3.8rem'; modalPrizeImg.textContent = '🎁' }

  modalPrize.textContent = r.name; modalDesc.textContent = r.desc
  modalBadgeWrap.innerHTML = ''
  if (r.rarity === 'rare') { const b = document.createElement('span'); b.className = 'badge-rare'; b.textContent = '⭐ RARE DROP'; modalBadgeWrap.appendChild(b) }
  else if (r.rarity === 'ultra') { const b = document.createElement('span'); b.className = 'badge-ultra'; b.textContent = '🔥 ULTRA RARE DROP'; modalBadgeWrap.appendChild(b) }

  spawnConfetti(r.rarity ? 65 : 35)
  modalOverlay.classList.add('open')
}

function closeModal() { modalOverlay.classList.remove('open'); modalConfetti.innerHTML = '' }

function spawnConfetti(n) {
  modalConfetti.innerHTML = ''
  const cols = ['#fbbf24', '#a855f7', '#00c8ff', '#22d3a0', '#ff4757', '#ec4899']
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div'); p.className = 'confetti-piece'
    p.style.left = `${Math.random() * 100}%`; p.style.background = cols[Math.floor(Math.random() * cols.length)]
    p.style.width = `${6 + Math.random() * 8}px`; p.style.height = `${6 + Math.random() * 8}px`
    p.style.animationDuration = `${1 + Math.random() * 1.5}s`; p.style.animationDelay = `${Math.random() * .5}s`
    modalConfetti.appendChild(p)
  }
}

/* ----------------------------------------------------------
   16. HISTORY
---------------------------------------------------------- */
const RNAMES = ['CoolDude99', 'XxProGamerxX', 'NoobDestroyer', 'LegendSlayer', 'StarCraft77', 'SilverWolf', 'NeonRider', 'CryptoKing', 'BlazeFire', 'IceQueen', 'ThunderStrike', 'MythBuster']

function addHistory(r) {
  const name = RNAMES[Math.floor(Math.random() * RNAMES.length)]
  const avs = ['👾', '🤖', '🦊', '💀', '🌟', '🐉', '🦄', '🤡', '👽', '🔥']
  const av = avs[Math.floor(Math.random() * avs.length)]
  let badge = ''
  if (r.rarity === 'rare') badge = '<span class="rare-badge">RARE!</span>'
  if (r.rarity === 'ultra') badge = '<span class="rare-badge ultra-badge">ULTRA RARE!</span>'
  const it = document.createElement('div')
  it.className = `history-item${r.rarity === 'rare' ? ' rare' : r.rarity === 'ultra' ? ' ultra' : ''}`
  it.innerHTML = `<span class="history-avatar">${av}</span><span class="history-player">${name}</span><span class="history-won">won</span><span class="history-prize ${r.hClass}">${r.name}</span>${badge}`
  historyList.insertBefore(it, historyList.firstChild)
  while (historyList.children.length > 8) historyList.removeChild(historyList.lastChild)
}

function setStatus(txt, color = '#00c8ff') {
  statusText.textContent = txt; statusText.style.color = color; statusText.style.textShadow = `0 0 12px ${color}80`
}

/* ----------------------------------------------------------
   17. PARTICLES
---------------------------------------------------------- */
function createParticles() {
  const c = document.getElementById('particles'); c.innerHTML = ''
  const cols = ['#00c8ff', '#a855f7', '#fbbf24', '#22d3a0', '#ff4757']
  const n = window.innerWidth < 600 ? 16 : 28
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div'); p.className = 'particle'
    const sz = 3 + Math.random() * 5
    p.style.cssText = `width:${sz}px;height:${sz}px;left:${Math.random() * 100}%;background:${cols[Math.floor(Math.random() * cols.length)]};animation-duration:${9 + Math.random() * 12}s;animation-delay:${Math.random() * 10}s;opacity:0;`
    c.appendChild(p)
  }
}

/* ----------------------------------------------------------
   18. EVENTS
---------------------------------------------------------- */
spinBtn.onclick = spin
modalClose.onclick = closeModal
closeBtn.onclick = closeModal
claimBtn.onclick = () => {
  alert("Tabriklaymiz! Yutuq saqlandi.")
  closeModal()
}
modalOverlay.onclick = e => { if (e.target === modalOverlay) closeModal() }
limitClose.onclick = () => limitOverlay.classList.remove('open')
limitOverlay.onclick = e => { if (e.target === limitOverlay) limitOverlay.classList.remove('open') }

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return
  closeModal()
  limitOverlay.classList.remove('open')
  googleSuccessOverlay.classList.remove('open')
  closeAuth(registerOverlay)
  closeAuth(loginOverlay)
})

/* ----------------------------------------------------------
   19. INIT
---------------------------------------------------------- */
async function init() {
  createParticles()
  setupCanvas()
  drawWheel(currentAngle)

  renderHeader()
  updateSpinsUI()
  if (spinsLeft() > 0) setStatus('Ready to spin', '#00c8ff')

  setTimeout(() => { if (typeof google === 'undefined') renderFallbackGoogleBtns() }, 2500)

  await loadPrizeImages()
  drawWheel(currentAngle)
}

let rszT
window.addEventListener('resize', () => {
  clearTimeout(rszT)
  rszT = setTimeout(() => { setupCanvas(); drawWheel(currentAngle) }, 180)
})

init()
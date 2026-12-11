// Landing page behaviour: reveals, demo tabs, platform-aware download CTA, QR code, sticky bar.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Reveal on scroll (content stays visible without JS)
  const items = document.querySelectorAll('.reveal')
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .12 })
    items.forEach((el, i) => { el.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(el) })
  } else items.forEach((el) => el.classList.add('in'))

  // Live demo tabs switch the embedded app's route
  const frame = document.getElementById('demo-frame')
  document.querySelectorAll('.demo-tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.demo-tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)))
    try { frame.contentWindow.location.hash = '#' + b.dataset.route } catch { frame.src = './app/?embed=1#' + b.dataset.route }
  }))

  // Platform detection: Android gets the APK directly, iPhone jumps to the Safari steps
  const ua = navigator.userAgent
  const cta = document.getElementById('cta-main')
  if (/android/i.test(ua)) {
    cta.href = document.querySelector('#dl-android .btn').href
    cta.textContent = 'تحميل التطبيق للأندرويد'
    document.getElementById('dl-android').classList.add('mine')
  } else if (/iphone|ipad|ipod/i.test(ua)) {
    cta.href = '#dl-ios'
    cta.textContent = 'التثبيت على الآيفون'
    document.getElementById('dl-ios').classList.add('mine')
  }

  // QR code for desktop visitors (image service, only the page URL is sent)
  const qr = document.getElementById('qr')
  if (qr) qr.src = 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&color=0b4a59&data=' + encodeURIComponent(location.origin + location.pathname)

  // Sticky download bar after the hero
  const sticky = document.getElementById('sticky')
  const hero = document.querySelector('.hero')
  if (sticky && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => sticky.classList.toggle('show', !e.isIntersecting)).observe(hero)
  }
})()

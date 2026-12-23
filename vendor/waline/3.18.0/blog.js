import { pageviewCount } from './pageview.js'

const el = document.getElementById('wcomments')
const { server: serverURL, path, placeholder, pageSize } = el.dataset
const options = { serverURL, path, lang: 'zh-CN' }

// Count the canonical page once, independently of the lazy comment widget.
if (document.querySelector('.waline-pageview-count')) {
  if (document.prerendering) {
    document.addEventListener('prerenderingchange', () => pageviewCount(options), { once: true })
  } else {
    pageviewCount(options)
  }
}

async function loadComments() {
  el.textContent = '正在加载评论…'
  const css = document.createElement('link')
  css.rel = 'stylesheet'
  css.href = new URL('./waline.css', import.meta.url).href
  const styles = new Promise((resolve, reject) => {
    css.onload = resolve
    css.onerror = reject
  })
  document.head.appendChild(css)
  try {
    const [{ init }] = await Promise.all([import('./waline.js'), styles])
    init({
      ...options, el,
      dark: 'html[theme="dark"]',
      locale: { placeholder },
      pageSize: Number(pageSize),
      meta: ['nick', 'mail', 'link'],
      requiredMeta: ['nick'],
      login: 'disable',
      pageview: false,
      emoji: false,
      search: false,
      imageUploader: false,
      highlighter: false,
      texRenderer: false
    })
  } catch (error) {
    css.remove()
    el.textContent = '评论组件暂时无法加载。'
    const retry = document.createElement('button')
    retry.type = 'button'
    retry.textContent = '重新加载'
    retry.addEventListener('click', loadComments, { once: true })
    el.appendChild(retry)
    console.error('Waline failed to load', error)
  }
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return
    observer.disconnect()
    loadComments()
  }, { rootMargin: '240px' })
  observer.observe(el)
} else {
  loadComments()
}

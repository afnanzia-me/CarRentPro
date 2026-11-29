export function isActiveNavigation(pathname: string, href: string, hrefs: string[]) {
  const matches = hrefs.filter(item => pathname === item || pathname.startsWith(`${item}/`))
  if (!matches.length) return false
  const longest = matches.reduce((best, item) => item.length > best.length ? item : best)
  return href === longest
}

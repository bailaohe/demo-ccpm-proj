// 移动端rem适配工具
export function setRootPixel(): void {
  function refreshRem(): void {
    const width = document.documentElement.clientWidth
    const rem = width / 10 // 以10rem为基准宽度
    document.documentElement.style.fontSize = rem + 'px'
  }

  // 页面加载时设置
  refreshRem()
  
  // 窗口大小改变时重新设置
  window.addEventListener('resize', refreshRem, false)
  window.addEventListener('orientationchange', refreshRem, false)
}

// 获取当前rem值
export function getCurrentRem(): number {
  return parseFloat(document.documentElement.style.fontSize) || 16
}
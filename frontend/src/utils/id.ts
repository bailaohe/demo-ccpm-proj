/**
 * ID生成工具函数
 */

/**
 * 生成唯一ID
 * 格式: timestamp-random
 */
export function generateId(): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substr(2, 9)
  return `${timestamp}-${random}`
}

/**
 * 生成UUID v4
 */
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

/**
 * 生成短ID（8位）
 */
export function generateShortId(): string {
  return Math.random().toString(36).substr(2, 8)
}

/**
 * 检查ID格式是否有效
 */
export function isValidId(id: string): boolean {
  if (!id || typeof id !== 'string') return false
  
  // 支持UUID格式
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (uuidRegex.test(id)) return true
  
  // 支持自定义格式 (timestamp-random)
  const customRegex = /^[a-z0-9]+-[a-z0-9]+$/i
  if (customRegex.test(id)) return true
  
  return false
}
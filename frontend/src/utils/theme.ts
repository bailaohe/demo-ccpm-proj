// 主题管理器
export interface ThemeColors {
  primary: string
  success: string
  warning: string
  danger: string
  textPrimary: string
  textSecondary: string
  textTertiary: string
  background: string
  backgroundLight: string
  backgroundDark: string
  surface: string
  border: string
  shadow: string
}

export interface Theme {
  name: string
  displayName: string
  colors: ThemeColors
  isDark: boolean
}

// 浅色主题
export const lightTheme: Theme = {
  name: 'light',
  displayName: '浅色模式',
  isDark: false,
  colors: {
    primary: '#1989fa',
    success: '#07c160',
    warning: '#ff976a',
    danger: '#ee0a24',
    textPrimary: '#323233',
    textSecondary: '#646566',
    textTertiary: '#969799',
    background: '#f7f8fa',
    backgroundLight: '#ffffff',
    backgroundDark: '#f0f1f3',
    surface: '#ffffff',
    border: '#ebedf0',
    shadow: 'rgba(0, 0, 0, 0.1)'
  }
}

// 深色主题
export const darkTheme: Theme = {
  name: 'dark',
  displayName: '深色模式',
  isDark: true,
  colors: {
    primary: '#4fc3f7',
    success: '#4caf50',
    warning: '#ff9800',
    danger: '#f44336',
    textPrimary: '#ffffff',
    textSecondary: '#b0b0b0',
    textTertiary: '#888888',
    background: '#121212',
    backgroundLight: '#1e1e1e',
    backgroundDark: '#000000',
    surface: '#1e1e1e',
    border: '#333333',
    shadow: 'rgba(0, 0, 0, 0.3)'
  }
}

// 蓝色主题
export const blueTheme: Theme = {
  name: 'blue',
  displayName: '蓝色主题',
  isDark: false,
  colors: {
    primary: '#2196f3',
    success: '#4caf50',
    warning: '#ff9800',
    danger: '#f44336',
    textPrimary: '#1a237e',
    textSecondary: '#3f51b5',
    textTertiary: '#7986cb',
    background: '#e3f2fd',
    backgroundLight: '#ffffff',
    backgroundDark: '#bbdefb',
    surface: '#ffffff',
    border: '#90caf9',
    shadow: 'rgba(33, 150, 243, 0.2)'
  }
}

// 绿色主题
export const greenTheme: Theme = {
  name: 'green',
  displayName: '绿色主题',
  isDark: false,
  colors: {
    primary: '#4caf50',
    success: '#8bc34a',
    warning: '#ff9800',
    danger: '#f44336',
    textPrimary: '#1b5e20',
    textSecondary: '#388e3c',
    textTertiary: '#66bb6a',
    background: '#e8f5e8',
    backgroundLight: '#ffffff',
    backgroundDark: '#c8e6c9',
    surface: '#ffffff',
    border: '#a5d6a7',
    shadow: 'rgba(76, 175, 80, 0.2)'
  }
}

// 紫色主题
export const purpleTheme: Theme = {
  name: 'purple',
  displayName: '紫色主题',
  isDark: false,
  colors: {
    primary: '#9c27b0',
    success: '#4caf50',
    warning: '#ff9800',
    danger: '#f44336',
    textPrimary: '#4a148c',
    textSecondary: '#7b1fa2',
    textTertiary: '#ba68c8',
    background: '#f3e5f5',
    backgroundLight: '#ffffff',
    backgroundDark: '#e1bee7',
    surface: '#ffffff',
    border: '#ce93d8',
    shadow: 'rgba(156, 39, 176, 0.2)'
  }
}

// 可用主题列表
export const availableThemes: Theme[] = [
  lightTheme,
  darkTheme,
  blueTheme,
  greenTheme,
  purpleTheme
]

// 主题管理类
export class ThemeManager {
  private currentTheme: Theme = lightTheme
  private listeners: Array<(theme: Theme) => void> = []
  private mediaQuery: MediaQueryList | null = null

  constructor() {
    this.initSystemThemeDetection()
    this.loadSavedTheme()
  }

  // 初始化系统主题检测
  private initSystemThemeDetection() {
    if (typeof window !== 'undefined') {
      this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      this.mediaQuery.addListener(this.handleSystemThemeChange.bind(this))
    }
  }

  // 处理系统主题变化
  private handleSystemThemeChange(e: MediaQueryListEvent) {
    const savedTheme = this.getSavedTheme()
    if (savedTheme === 'system') {
      this.applySystemTheme()
    }
  }

  // 获取保存的主题
  private getSavedTheme(): string {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('app-theme') || 'system'
    }
    return 'system'
  }

  // 保存主题设置
  private saveTheme(themeName: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('app-theme', themeName)
    }
  }

  // 加载保存的主题
  private loadSavedTheme() {
    const savedTheme = this.getSavedTheme()
    
    if (savedTheme === 'system') {
      this.applySystemTheme()
    } else {
      const theme = availableThemes.find(t => t.name === savedTheme)
      if (theme) {
        this.setTheme(theme, false)
      } else {
        this.applySystemTheme()
      }
    }
  }

  // 应用系统主题
  private applySystemTheme() {
    const isDarkMode = this.mediaQuery?.matches || false
    const theme = isDarkMode ? darkTheme : lightTheme
    this.setTheme(theme, false)
  }

  // 设置主题
  setTheme(theme: Theme, save: boolean = true) {
    this.currentTheme = theme
    this.applyThemeToDOM(theme)
    
    if (save) {
      this.saveTheme(theme.name)
    }
    
    // 通知监听器
    this.listeners.forEach(listener => listener(theme))
  }

  // 设置系统主题
  setSystemTheme() {
    this.saveTheme('system')
    this.applySystemTheme()
  }

  // 应用主题到DOM
  private applyThemeToDOM(theme: Theme) {
    if (typeof document === 'undefined') return

    const root = document.documentElement
    
    // 设置CSS变量
    Object.entries(theme.colors).forEach(([key, value]) => {
      const cssVar = `--theme-${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`
      root.style.setProperty(cssVar, value)
    })

    // 设置Vant组件的主题变量
    const vantVars = {
      '--van-primary-color': theme.colors.primary,
      '--van-success-color': theme.colors.success,
      '--van-warning-color': theme.colors.warning,
      '--van-danger-color': theme.colors.danger,
      '--van-text-color': theme.colors.textPrimary,
      '--van-text-color-2': theme.colors.textSecondary,
      '--van-text-color-3': theme.colors.textTertiary,
      '--van-background-color': theme.colors.background,
      '--van-background-color-light': theme.colors.backgroundLight,
      '--van-border-color': theme.colors.border
    }

    Object.entries(vantVars).forEach(([key, value]) => {
      root.style.setProperty(key, value)
    })

    // 设置body类名
    document.body.className = document.body.className
      .replace(/theme-\w+/g, '')
      .trim()
    document.body.classList.add(`theme-${theme.name}`)
    
    if (theme.isDark) {
      document.body.classList.add('theme-dark')
    } else {
      document.body.classList.remove('theme-dark')
    }
  }

  // 获取当前主题
  getCurrentTheme(): Theme {
    return this.currentTheme
  }

  // 切换深色/浅色模式
  toggleDarkMode() {
    const newTheme = this.currentTheme.isDark ? lightTheme : darkTheme
    this.setTheme(newTheme)
  }

  // 获取下一个主题
  getNextTheme(): Theme {
    const currentIndex = availableThemes.findIndex(t => t.name === this.currentTheme.name)
    const nextIndex = (currentIndex + 1) % availableThemes.length
    return availableThemes[nextIndex]
  }

  // 循环切换主题
  cycleTheme() {
    const nextTheme = this.getNextTheme()
    this.setTheme(nextTheme)
  }

  // 添加主题变化监听器
  addListener(callback: (theme: Theme) => void) {
    this.listeners.push(callback)
    return () => {
      const index = this.listeners.indexOf(callback)
      if (index > -1) {
        this.listeners.splice(index, 1)
      }
    }
  }

  // 获取主题的CSS类名
  getThemeClasses(theme?: Theme): string[] {
    const targetTheme = theme || this.currentTheme
    const classes = [`theme-${targetTheme.name}`]
    
    if (targetTheme.isDark) {
      classes.push('theme-dark')
    }
    
    return classes
  }

  // 销毁主题管理器
  destroy() {
    if (this.mediaQuery) {
      this.mediaQuery.removeListener(this.handleSystemThemeChange.bind(this))
    }
    this.listeners = []
  }
}

// 创建单例主题管理器
export const themeManager = new ThemeManager()
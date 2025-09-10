const fs = require('fs')
const path = require('path')

/**
 * 微信小程序构建后处理脚本
 */
async function postBuildMiniProgram() {
  const distDir = path.resolve(__dirname, '../dist/mp-wechat')
  
  try {
    // 1. 创建app.json配置文件
    const appConfig = {
      pages: [
        'pages/index/index',
        'pages/settings/settings'
      ],
      window: {
        backgroundTextStyle: 'light',
        navigationBarBackgroundColor: '#2196F3',
        navigationBarTitleText: '待办事项',
        navigationBarTextStyle: 'white',
        backgroundColor: '#f5f5f5'
      },
      tabBar: {
        color: '#666666',
        selectedColor: '#2196F3',
        backgroundColor: '#ffffff',
        borderStyle: 'black',
        list: [
          {
            pagePath: 'pages/index/index',
            text: '首页',
            iconPath: 'assets/icons/home.png',
            selectedIconPath: 'assets/icons/home-active.png'
          },
          {
            pagePath: 'pages/settings/settings',
            text: '设置',
            iconPath: 'assets/icons/settings.png',
            selectedIconPath: 'assets/icons/settings-active.png'
          }
        ]
      },
      permission: {
        'scope.userLocation': {
          desc: '获取位置信息用于定位功能'
        }
      },
      requiredBackgroundModes: ['location'],
      networkTimeout: {
        request: 10000,
        connectSocket: 10000,
        uploadFile: 10000,
        downloadFile: 10000
      }
    }

    fs.writeFileSync(
      path.join(distDir, 'app.json'),
      JSON.stringify(appConfig, null, 2)
    )

    // 2. 创建project.config.json配置文件
    const projectConfig = {
      description: '待办事项管理小程序',
      packOptions: {
        ignore: [],
        include: []
      },
      setting: {
        urlCheck: false,
        es6: true,
        enhance: true,
        postcss: true,
        preloadBackgroundData: false,
        minified: true,
        newFeature: false,
        coverView: true,
        nodeModules: false,
        autoAudits: false,
        showShadowRootInWxmlPanel: true,
        scopeDataCheck: false,
        uglifyFileName: false,
        checkInvalidKey: true,
        checkSiteMap: true,
        uploadWithSourceMap: true,
        compileHotReLoad: false,
        lazyloadPlaceholderEnable: false,
        useMultiFrameRuntime: true,
        useApiHook: true,
        useApiHostProcess: true,
        babelSetting: {
          ignore: [],
          disablePlugins: [],
          outputPath: ''
        },
        enableEngineNative: false,
        useIsolateContext: false,
        userConfirmedBundleSwitch: false,
        packNpmManually: false,
        packNpmRelationList: [],
        minifyWXSS: true,
        disableUseStrict: false,
        minifyWXML: true,
        showES6CompileOption: false,
        useCompilerPlugins: false
      },
      compileType: 'miniprogram',
      libVersion: '2.19.4',
      appid: 'wxd12345678901234567',
      projectname: 'todo-miniprogram',
      condition: {}
    }

    fs.writeFileSync(
      path.join(distDir, 'project.config.json'),
      JSON.stringify(projectConfig, null, 2)
    )

    // 3. 创建sitemap.json配置文件
    const sitemapConfig = {
      desc: '关于本文件的更多信息，请参考文档 https://developers.weixin.qq.com/miniprogram/dev/framework/sitemap.html',
      rules: [
        {
          action: 'allow',
          page: '*'
        }
      ]
    }

    fs.writeFileSync(
      path.join(distDir, 'sitemap.json'),
      JSON.stringify(sitemapConfig, null, 2)
    )

    // 4. 创建页面目录结构
    const pagesDir = path.join(distDir, 'pages')
    if (!fs.existsSync(pagesDir)) {
      fs.mkdirSync(pagesDir, { recursive: true })
    }

    // 创建index页面目录
    const indexPageDir = path.join(pagesDir, 'index')
    if (!fs.existsSync(indexPageDir)) {
      fs.mkdirSync(indexPageDir, { recursive: true })
    }

    // 创建settings页面目录
    const settingsPageDir = path.join(pagesDir, 'settings')
    if (!fs.existsSync(settingsPageDir)) {
      fs.mkdirSync(settingsPageDir, { recursive: true })
    }

    // 5. 复制HTML文件并重命名为wxml
    const indexHtml = path.join(distDir, 'index.html')
    if (fs.existsSync(indexHtml)) {
      const htmlContent = fs.readFileSync(indexHtml, 'utf8')
      
      // 提取body内容作为小程序页面
      const bodyMatch = htmlContent.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
      const bodyContent = bodyMatch ? bodyMatch[1] : '<div id="app"></div>'
      
      // 转换为小程序格式
      const wxmlContent = bodyContent
        .replace(/<div id="app"><\/div>/g, '<view class="container"><view id="app"></view></view>')
        .replace(/class="/g, 'class="')
        .replace(/style="/g, 'style="')
      
      fs.writeFileSync(path.join(indexPageDir, 'index.wxml'), wxmlContent)
      
      // 创建页面配置文件
      const pageConfig = {
        navigationBarTitleText: '待办事项'
      }
      fs.writeFileSync(
        path.join(indexPageDir, 'index.json'),
        JSON.stringify(pageConfig, null, 2)
      )
      
      // 创建页面脚本文件
      const pageScript = `
// pages/index/index.js
Page({
  data: {},
  onLoad: function (options) {
    // 页面加载
  },
  onReady: function () {
    // 页面初次渲染完成
  },
  onShow: function () {
    // 页面显示
  },
  onHide: function () {
    // 页面隐藏
  },
  onUnload: function () {
    // 页面卸载
  }
})
`
      fs.writeFileSync(path.join(indexPageDir, 'index.js'), pageScript)
      
      // 创建样式文件
      fs.writeFileSync(path.join(indexPageDir, 'index.wxss'), '/* 页面样式 */')
    }

    // 6. 处理CSS文件
    const cssFiles = fs.readdirSync(distDir).filter(file => file.endsWith('.css'))
    cssFiles.forEach(cssFile => {
      const cssPath = path.join(distDir, cssFile)
      const wxssPath = path.join(distDir, cssFile.replace('.css', '.wxss'))
      fs.renameSync(cssPath, wxssPath)
    })

    console.log('✅ 微信小程序构建后处理完成')
    console.log(`📁 输出目录: ${distDir}`)
    console.log('📝 已生成的文件:')
    console.log('   - app.json (小程序配置)')
    console.log('   - project.config.json (项目配置)')
    console.log('   - sitemap.json (站点地图)')
    console.log('   - pages/ (页面目录)')
    console.log('   - *.wxss (样式文件)')

  } catch (error) {
    console.error('❌ 微信小程序构建后处理失败:', error)
    process.exit(1)
  }
}

// 运行脚本
if (require.main === module) {
  postBuildMiniProgram()
}

module.exports = postBuildMiniProgram
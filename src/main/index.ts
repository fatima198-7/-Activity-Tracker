import { app, shell, BrowserWindow, ipcMain, Menu, Tray } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import fs from 'fs'
import path from 'path'
import icon from '../../resources/icon.png?asset'

let mainWindow: BrowserWindow
let tray: Tray | null = null

// Activity tracking
let sessionStart = Date.now()
let totalUsage = 0
let isQuitting = false

const usageFile = path.join(app.getPath('userData'), 'usage.json')

function loadUsage() {
  if (fs.existsSync(usageFile)) {
    const data = JSON.parse(fs.readFileSync(usageFile, 'utf-8'))
    totalUsage = data.totalUsage || 0
  }
}

function saveUsage() {
  fs.writeFileSync(usageFile, JSON.stringify({ totalUsage }))
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 600,
    show: false,
    autoHideMenuBar: false,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  //  close → tray
  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault()
      mainWindow.hide()
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.task.tracker')

  loadUsage()

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC → usage
  ipcMain.handle('get-usage', () => {
    return totalUsage + (Date.now() - sessionStart)
  })

  createWindow()

  // 🧩 Menu
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: 'File',
        submenu: [
          {
            label: 'Reset Usage',
            click: () => {
              totalUsage = 0
              saveUsage()
            }
          },
          { role: 'quit' }
        ]
      },
      { role: 'viewMenu' }
    ])
  )

  // 🧩 Tray
  tray = new Tray(icon)
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: 'Show App',
        click: () => {
          if (mainWindow) {
            mainWindow.show()
            mainWindow.focus()
          } else {
            createWindow()
          }
        }
      },
      {
        label: 'Quit',
        click: () => {
          isQuitting = true
          app.quit()
        }
      }
    ])
  )

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('before-quit', () => {
  isQuitting = true
  totalUsage += Date.now() - sessionStart
  saveUsage()
})

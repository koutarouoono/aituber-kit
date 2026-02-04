import type { NextApiRequest, NextApiResponse } from 'next'
import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'

const execAsync = promisify(exec)

type Data = {
  fonts?: string[]
  error?: string
}

// WSL環境かどうかをチェック
const isWSL = (): boolean => {
  try {
    const release = fs.readFileSync('/proc/version', 'utf8').toLowerCase()
    return release.includes('microsoft') || release.includes('wsl')
  } catch {
    return false
  }
}

// Windowsフォントを取得（WSL経由）
const getWindowsFontsFromWSL = async (): Promise<string[]> => {
  try {
    // PowerShell.exeを使ってWindowsのフォントを取得
    const { stdout } = await execAsync(
      'powershell.exe -NoProfile -Command "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Add-Type -AssemblyName System.Drawing; [System.Drawing.FontFamily]::Families | ForEach-Object { $_.Name }"',
      {
        encoding: 'utf8',
        maxBuffer: 1024 * 1024 * 10,
      }
    )
    return stdout
      .split('\n')
      .map((f) => f.trim().replace(/\r/g, ''))
      .filter((f) => f.length > 0)
  } catch (error) {
    console.error('Failed to get Windows fonts from WSL:', error)
    return []
  }
}

// Linuxフォントを取得（fc-list）
const getLinuxFonts = async (): Promise<string[]> => {
  try {
    const { stdout } = await execAsync('fc-list : family | sort | uniq', {
      encoding: 'utf8',
      maxBuffer: 1024 * 1024 * 10,
    })
    return stdout
      .split('\n')
      .map((f) => f.trim().split(',')[0].trim())
      .filter((f) => f.length > 0)
  } catch (error) {
    console.error('Failed to get Linux fonts:', error)
    return []
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<Data>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const platform = process.platform
    let fonts: string[] = []

    if (platform === 'win32') {
      // Windows: PowerShellでフォントリストを取得
      const { stdout } = await execAsync(
        'chcp 65001 >nul && powershell -NoProfile -Command "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Add-Type -AssemblyName System.Drawing; [System.Drawing.FontFamily]::Families | ForEach-Object { $_.Name }"',
        {
          encoding: 'utf8',
          maxBuffer: 1024 * 1024 * 10,
        }
      )
      fonts = stdout
        .split('\n')
        .map((f) => f.trim())
        .filter((f) => f.length > 0)
    } else if (platform === 'darwin') {
      // macOS: fc-listを使用
      fonts = await getLinuxFonts()
    } else {
      // Linux（WSLを含む）
      if (isWSL()) {
        // WSL環境: Windowsフォントを取得
        fonts = await getWindowsFontsFromWSL()
      } else {
        // 通常のLinux: fc-listを使用
        fonts = await getLinuxFonts()
      }
    }

    // 重複を除去してソート
    const uniqueFonts = [...new Set(fonts)].sort((a, b) =>
      a.localeCompare(b, 'ja')
    )

    res.status(200).json({ fonts: uniqueFonts })
  } catch (error) {
    console.error('Error fetching system fonts:', error)
    // エラー時は空の配列を返す（デフォルトフォントのみ使用可能）
    res.status(200).json({ fonts: [] })
  }
}

import { useState, useEffect } from 'react'
import settingsStore from '@/features/stores/settings'

// フォントが利用可能かチェックする関数
const checkFontAvailability = (fontName: string): boolean => {
  if (typeof document === 'undefined' || fontName === 'default') return true

  // Canvas APIを使ってフォントの利用可能性をチェック
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) return false

  const testString = 'abcdefghijklmnopqrstuvwxyz0123456789'
  const fontSize = 72

  // デフォルトフォントで描画
  context.font = `${fontSize}px monospace`
  const defaultWidth = context.measureText(testString).width

  // 指定フォントで描画
  context.font = `${fontSize}px "${fontName}", monospace`
  const testWidth = context.measureText(testString).width

  // 幅が異なればフォントが利用可能
  return defaultWidth !== testWidth
}

export const AssistantText = ({ message }: { message: string }) => {
  const characterName = settingsStore((s) => s.characterName)
  const showCharacterName = settingsStore((s) => s.showCharacterName)
  const showPresetQuestions = settingsStore((s) => s.showPresetQuestions)
  const presetQuestions = settingsStore((s) => s.presetQuestions)
  const assistantTextFontSize = settingsStore((s) => s.assistantTextFontSize)
  const assistantTextFontFamily = settingsStore(
    (s) => s.assistantTextFontFamily
  )
  const assistantTextColor = settingsStore((s) => s.assistantTextColor)

  const [effectiveFontFamily, setEffectiveFontFamily] = useState('inherit')

  // フォントの利用可能性をチェックしてフォールバック
  useEffect(() => {
    if (assistantTextFontFamily === 'default') {
      setEffectiveFontFamily('inherit')
    } else if (checkFontAvailability(assistantTextFontFamily)) {
      setEffectiveFontFamily(`"${assistantTextFontFamily}", sans-serif`)
    } else {
      // フォントが利用できない場合はデフォルトにフォールバック
      console.warn(
        `Font "${assistantTextFontFamily}" is not available, falling back to default`
      )
      setEffectiveFontFamily('inherit')
    }
  }, [assistantTextFontFamily])

  // Check if preset questions should be shown AND there are actual questions
  const shouldShowPresetQuestions =
    showPresetQuestions && presetQuestions.length > 0

  return (
    <div
      className={`absolute bottom-0 left-0 ${shouldShowPresetQuestions ? 'md:mb-[180px] mb-[180px]' : 'md:mb-[96px] mb-[80px]'} w-full z-10`}
    >
      <div className="mx-auto max-w-4xl w-full p-4">
        <div className="bg-transparent rounded-lg">
          {showCharacterName && (
            <div className="px-6 py-2 bg-secondary rounded-t-lg text-theme font-bold tracking-wider">
              {characterName}
            </div>
          )}
          <div className="px-6 py-4">
            <div
              className="line-clamp-4 font-bold"
              style={{
                fontSize: `${assistantTextFontSize}px`,
                fontFamily: effectiveFontFamily,
                color: assistantTextColor,
              }}
            >
              {message.replace(/\[([a-zA-Z]*?)\]/g, '')}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

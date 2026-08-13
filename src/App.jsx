import { useCallback, useRef, useState } from 'react'
import './App.css'
import { ConversionError, csvToJson, jsonToCsv, jsonToPrettyString } from './utils/convert'
import { SAMPLE_CSV, SAMPLE_JSON } from './utils/sampleData'

const MODES = {
  JSON_TO_CSV: 'JSON_TO_CSV',
  CSV_TO_JSON: 'CSV_TO_JSON',
}

function DropZone({ accept, onFile, label }) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef(null)

  const handleFiles = useCallback(
    (files) => {
      const file = files && files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => onFile(String(reader.result ?? ''))
      reader.readAsText(file, 'utf-8')
    },
    [onFile],
  )

  return (
    <div
      className={`drop-zone${isDragging ? ' drop-zone--dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setIsDragging(false)
        handleFiles(e.dataTransfer.files)
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click()
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="drop-zone__input"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <p>{label}</p>
      <p className="drop-zone__hint">クリックしてファイルを選択、またはドラッグ＆ドロップ</p>
    </div>
  )
}

function App() {
  const [mode, setMode] = useState(MODES.JSON_TO_CSV)
  const [inputText, setInputText] = useState('')
  const [outputText, setOutputText] = useState('')
  const [outputFilename, setOutputFilename] = useState('')
  const [error, setError] = useState('')

  const isJsonToCsv = mode === MODES.JSON_TO_CSV

  const switchMode = (nextMode) => {
    if (nextMode === mode) return
    setMode(nextMode)
    setInputText('')
    setOutputText('')
    setOutputFilename('')
    setError('')
  }

  const handleConvert = () => {
    setError('')
    setOutputText('')
    setOutputFilename('')
    try {
      if (isJsonToCsv) {
        const csv = jsonToCsv(inputText)
        setOutputText(csv)
        setOutputFilename('converted.csv')
      } else {
        const json = csvToJson(inputText)
        setOutputText(jsonToPrettyString(json))
        setOutputFilename('converted.json')
      }
    } catch (e) {
      if (e instanceof ConversionError) {
        setError(e.message)
      } else {
        setError('変換中に予期しないエラーが発生しました。入力内容を確認してください。')
      }
    }
  }

  const handleSample = () => {
    setInputText(isJsonToCsv ? SAMPLE_JSON : SAMPLE_CSV)
    setError('')
    setOutputText('')
    setOutputFilename('')
  }

  const handleClear = () => {
    setInputText('')
    setOutputText('')
    setOutputFilename('')
    setError('')
  }

  const handleDownload = () => {
    if (!outputText || !outputFilename) return
    const mimeType = isJsonToCsv ? 'text/csv;charset=utf-8;' : 'application/json;charset=utf-8;'
    const blob = new Blob([outputText], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = outputFilename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>DataMorph</h1>
        <p className="app-subtitle">JSON / CSV Converter</p>
      </header>

      <div className="mode-toggle" role="tablist" aria-label="変換方向">
        <button
          type="button"
          role="tab"
          aria-selected={isJsonToCsv}
          className={`mode-toggle__button${isJsonToCsv ? ' mode-toggle__button--active' : ''}`}
          onClick={() => switchMode(MODES.JSON_TO_CSV)}
        >
          JSON → CSV
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isJsonToCsv}
          className={`mode-toggle__button${!isJsonToCsv ? ' mode-toggle__button--active' : ''}`}
          onClick={() => switchMode(MODES.CSV_TO_JSON)}
        >
          CSV → JSON
        </button>
      </div>

      <p className="privacy-notice">
        入力されたデータはサーバーへ送信されません。すべてブラウザ内で処理されます。
      </p>

      <main className="panels">
        <section className="panel">
          <h2 className="panel__title">入力（{isJsonToCsv ? 'JSON' : 'CSV'}）</h2>
          <textarea
            className="text-area"
            placeholder={isJsonToCsv ? 'ここにJSONを貼り付けてください' : 'ここにCSVを貼り付けてください'}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            spellCheck={false}
          />
          <DropZone
            accept={isJsonToCsv ? '.json,application/json' : '.csv,text/csv'}
            label={isJsonToCsv ? '.json ファイルを読み込む' : '.csv ファイルを読み込む'}
            onFile={(text) => {
              setInputText(text)
              setError('')
              setOutputText('')
              setOutputFilename('')
            }}
          />
          <div className="button-row">
            <button type="button" className="button button--primary" onClick={handleConvert}>
              変換する
            </button>
            <button type="button" className="button" onClick={handleSample}>
              サンプルを入力
            </button>
            <button type="button" className="button button--danger" onClick={handleClear}>
              クリア
            </button>
          </div>

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}
        </section>

        <section className="panel">
          <h2 className="panel__title">出力（{isJsonToCsv ? 'CSV' : 'JSON'}）</h2>
          <textarea
            className="text-area"
            placeholder="変換結果がここに表示されます"
            value={outputText}
            readOnly
            spellCheck={false}
          />
          <div className="button-row">
            <button
              type="button"
              className="button button--primary"
              onClick={handleDownload}
              disabled={!outputText}
            >
              {isJsonToCsv ? 'CSVをダウンロード' : 'JSONをダウンロード'}
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App

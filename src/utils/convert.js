import Papa from 'papaparse'

export class ConversionError extends Error {}

// --- JSON -> CSV -----------------------------------------------------

function cellToString(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  // オブジェクト・配列はJSON文字列として格納する
  return JSON.stringify(value)
}

export function jsonToCsv(jsonText) {
  let data
  try {
    data = JSON.parse(jsonText)
  } catch {
    throw new ConversionError('JSONとして解析できませんでした。構文を確認してください。')
  }

  if (!Array.isArray(data)) {
    throw new ConversionError('JSONは配列である必要があります。')
  }

  if (data.length === 0) {
    throw new ConversionError('データが空です。1件以上の要素を含めてください。')
  }

  if (!data.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item))) {
    throw new ConversionError('配列の要素はすべてオブジェクトである必要があります。')
  }

  // ヘッダーは登場順にすべてのキーを収集する
  const headers = []
  const seen = new Set()
  for (const item of data) {
    for (const key of Object.keys(item)) {
      if (!seen.has(key)) {
        seen.add(key)
        headers.push(key)
      }
    }
  }

  const rows = data.map((item) => headers.map((key) => cellToString(item[key])))

  const csv = Papa.unparse({ fields: headers, data: rows })
  return csv
}

// --- CSV -> JSON -----------------------------------------------------

export function csvToJson(csvText) {
  if (csvText.trim() === '') {
    throw new ConversionError('データが空です。CSVを入力してください。')
  }

  const result = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
  })

  if (result.errors && result.errors.length > 0) {
    const fatal = result.errors.find((e) => e.type !== 'FieldMismatch')
    if (fatal) {
      throw new ConversionError('CSVとして正常に解析できませんでした。書式を確認してください。')
    }
  }

  const headers = result.meta && result.meta.fields ? result.meta.fields : []
  if (headers.length === 0) {
    throw new ConversionError('ヘッダーが存在しません。1行目にヘッダーを含めてください。')
  }
  if (headers.some((h) => h === '' || h === undefined)) {
    throw new ConversionError('ヘッダーが存在しません。1行目にヘッダーを含めてください。')
  }

  if (result.data.length === 0) {
    throw new ConversionError('データが空です。ヘッダーの他に1行以上のデータを含めてください。')
  }

  return result.data
}

export function jsonToPrettyString(data) {
  return JSON.stringify(data, null, 2)
}

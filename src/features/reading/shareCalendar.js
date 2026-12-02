import { getCalendarDays } from './calendar'

/** 표시 중인 달력의 날짜와 독서량으로 공유용 PNG를 만든다. */
export const createCalendarImage = (month, records) => {
  const days = getCalendarDays(month)
  const canvas = document.createElement('canvas')
  canvas.width = 780
  canvas.height = 250 + (days.length / 7) * 120
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('CANVAS_UNAVAILABLE')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#121918'
  ctx.font = 'bold 32px sans-serif'
  const [year, number] = month.split('-')
  ctx.fillText(`${year}년 ${Number(number)}월 독서 기록`, 390, 60)
  ctx.font = '20px sans-serif'
  ctx.fillStyle = '#5d6a66'
  ;['일', '월', '화', '수', '목', '금', '토'].forEach((day, index) =>
    ctx.fillText(day, 75 + index * 105, 110),
  )
  const byDate = new Map(records.map((record) => [record.date, record]))
  days.forEach((date, index) => {
    if (!date) return
    const x = 35 + (index % 7) * 105
    const y = 130 + Math.floor(index / 7) * 120
    const record = byDate.get(date)
    const pages = record?.pages ?? 0
    const episodes = record?.episodes ?? 0
    const total = pages + episodes
    ctx.fillStyle = '#eef1ef'
    ctx.fillRect(x, y, 80, 70)
    if (total > 0) {
      const pagesHeight = (pages / total) * 70
      ctx.fillStyle = '#b5d4ec'
      ctx.fillRect(x, y, 80, 70 - pagesHeight)
      ctx.fillStyle = '#a0c7bf'
      ctx.fillRect(x, y + 70 - pagesHeight, 80, pagesHeight)
    }
    ctx.fillStyle = '#5d6a66'
    ctx.fillText(String(Number(date.slice(-2))), x + 40, y + 98)
  })
  ctx.font = '20px sans-serif'
  ;[
    ['#a0c7bf', '페이지'],
    ['#b5d4ec', '화'],
    ['#eef1ef', '기록 없음'],
  ].forEach(([color, label], index) => {
    const x = 195 + index * 145
    ctx.fillStyle = color
    ctx.fillRect(x, canvas.height - 52, 20, 20)
    ctx.fillStyle = '#5d6a66'
    ctx.fillText(label, x + 62, canvas.height - 35)
  })
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('IMAGE_FAILED'))),
      'image/png',
    ),
  )
}

/** 기기가 이미지 공유를 지원하지 않으면 PNG를 다운로드한다. */
export const shareCalendar = async (month, records) => {
  const blob = await createCalendarImage(month, records)
  const file = new File([blob], `NOSPO-독서기록-${month}.png`, { type: 'image/png' })
  const data = { files: [file], title: `${month} 독서 기록` }
  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    await navigator.share(data)
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

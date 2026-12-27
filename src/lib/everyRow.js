export const rowsPerRead = 1000

export async function readEveryRow(readRows) {
  const rows = []

  for (;;) {
    const { rows: nextRows, total } = await readRows(
      rows.length,
      rows.length + rowsPerRead - 1,
    )
    rows.push(...nextRows)

    if (nextRows.length === 0 || rows.length >= total) return rows
  }
}

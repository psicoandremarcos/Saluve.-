export function downloadJsonBackup(filename: string, payload: unknown) {
  const safeName = filename.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'saluve_backup';
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

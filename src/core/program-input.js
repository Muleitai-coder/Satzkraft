// Pure input boundary shared by pasted text, decoded links and file contents.
// Check UTF-8 bytes before parsing or cloning externally supplied programs.
function programInputSizeError(text) {
  if (typeof text !== 'string' || !text.length) return 'Die Datei ist leer.';
  if (text.length > 5_000_000 || new TextEncoder().encode(text).byteLength > 5_000_000) {
    return 'Das Programm ist größer als 5 MB. Kürze die KI-Antwort oder teile den Plan in kleinere Programme auf.';
  }
  return null;
}
if (typeof module === 'object' && module.exports) {
  module.exports = { programInputSizeError };
}

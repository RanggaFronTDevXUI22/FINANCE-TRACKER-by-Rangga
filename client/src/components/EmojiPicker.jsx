const EMOJIS = [
  '🍔', '🍜', '☕', '🛒', '🚗', '⛽', '🏠', '💡',
  '📱', '🎮', '🎬', '👕', '💊', '📚', '✈️', '🎁',
  '💰', '💼', '📈', '🏦', '🧾', '🎓', '🐶', '🧰',
]

function EmojiPicker({ value, onChange }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ketik/tempel emoji"
          className="w-40 rounded-lg border px-3 py-2"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-sm text-gray-500 hover:underline"
          >
            Hapus
          </button>
        )}
      </div>
      <div className="grid grid-cols-8 gap-1">
        {EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => onChange(e)}
            className={`rounded p-1 text-xl hover:bg-gray-100 ${
              value === e ? 'bg-blue-100' : ''
            }`}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}

export default EmojiPicker
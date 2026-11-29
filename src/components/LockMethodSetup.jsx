import { useState } from 'react'
import { Delete, Grid3x3, KeyRound } from 'lucide-react'
import PatternPad from './PatternPad.jsx'
import { pinLengthFor } from '../lib/pin.js'

const METHODS = [
  { id: 'pin4', label: '4-Digit PIN', hint: 'A short numeric code', icon: KeyRound },
  { id: 'pin6', label: '6-Digit PIN', hint: 'A longer numeric code', icon: KeyRound },
  { id: 'pattern', label: 'Pattern Lock', hint: 'Connect at least 4 dots', icon: Grid3x3 },
]

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']

export default function LockMethodSetup({ busy, onSave, onCancel }) {
  const [step, setStep] = useState('choose')
  const [type, setType] = useState('pin6')
  const [draft, setDraft] = useState('')
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [resetKey, setResetKey] = useState(0)

  const length = pinLengthFor(type)
  const confirming = step === 'confirm'

  function choose(next) {
    setType(next)
    setStep('create')
    setDraft('')
    setValue('')
    setError('')
    setResetKey((key) => key + 1)
  }

  function restart(message) {
    setError(message)
    setDraft('')
    setValue('')
    setStep('create')
    setResetKey((key) => key + 1)
  }

  async function accept(secret) {
    if (type === 'pattern' && secret.split('-').filter(Boolean).length < 4) {
      setError('Connect at least 4 dots.')
      setResetKey((key) => key + 1)
      return
    }

    if (!confirming) {
      setDraft(secret)
      setValue('')
      setError('')
      setStep('confirm')
      setResetKey((key) => key + 1)
      return
    }

    if (secret !== draft) {
      restart(type === 'pattern' ? 'Patterns do not match. Draw it again.' : 'PINs do not match. Try again.')
      return
    }

    await onSave(type, secret)
  }

  function press(key) {
    if (busy || !key) return
    setError('')
    if (key === 'del') {
      setValue((current) => current.slice(0, -1))
      return
    }
    if (value.length >= length) return
    const next = value + key
    setValue(next)
    if (next.length === length) void accept(next)
  }

  if (step === 'choose') {
    return (
      <div className="space-y-2">
        <p className="mb-3 text-sm text-slate-400">Choose how you want to unlock this device.</p>
        {METHODS.map((method) => {
          const Icon = method.icon
          return (
            <button
              key={method.id}
              type="button"
              onClick={() => choose(method.id)}
              className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 text-left"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent-bright">
                <Icon size={18} />
              </span>
              <span>
                <span className="block text-sm font-medium text-white">{method.label}</span>
                <span className="block text-xs text-slate-400">{method.hint}</span>
              </span>
            </button>
          )
        })}
        {onCancel ? (
          <button type="button" onClick={onCancel} className="w-full py-2 text-sm text-slate-400">
            Cancel
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div>
      <p className="mb-4 text-center text-sm text-slate-400">
        {confirming
          ? type === 'pattern'
            ? 'Draw the same pattern again to confirm.'
            : `Enter the ${length}-digit PIN again to confirm.`
          : type === 'pattern'
            ? 'Draw a pattern using at least 4 dots.'
            : `Enter a new ${length}-digit PIN.`}
      </p>

      {type === 'pattern' ? (
        <PatternPad disabled={busy} resetKey={resetKey} onComplete={(secret) => void accept(secret)} />
      ) : (
        <>
          <div className="mb-4 flex justify-center gap-3">
            {Array.from({ length }).map((_, index) => (
              <span
                key={index}
                className={`h-3.5 w-3.5 rounded-full border ${
                  index < value.length ? 'border-accent-bright bg-accent-bright' : 'border-white/20 bg-white/5'
                }`}
              />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {KEYS.map((key, index) =>
              key === '' ? (
                <span key={`empty-${index}`} />
              ) : (
                <button
                  key={key}
                  type="button"
                  disabled={busy}
                  onClick={() => press(key)}
                  className="flex h-14 items-center justify-center rounded-2xl bg-white/5 text-lg font-medium text-white"
                >
                  {key === 'del' ? <Delete size={18} /> : key}
                </button>
              ),
            )}
          </div>
        </>
      )}

      {error ? <p className="mt-3 text-center text-sm text-rose-300">{error}</p> : null}

      <button
        type="button"
        disabled={busy}
        onClick={() => setStep('choose')}
        className="mt-3 w-full py-2 text-sm text-slate-400"
      >
        Choose a different method
      </button>
    </div>
  )
}

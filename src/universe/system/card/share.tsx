'use client'

// Share (contracts/landing-dom.md › Share): the device's sheet on touch, else a copy that says so,
// else the address in a field, selected, to copy by hand.
import { useEffect, useRef, useState } from 'react'
import { motion } from '../../../../tokens/generated/tokens.ts'
import { announce } from '../../../ui/announcer.tsx'
import { Button } from '../../../ui/button.tsx'

type Shared = 'none' | 'copied' | 'manual'

export function Share({ path, title, coarse }: { path: string; title: string; coarse: boolean }) {
  const [shared, setShared] = useState<Shared>('none')
  const [url, setUrl] = useState('')
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (shared === 'manual') {
      field.current?.focus()
      field.current?.select()
    }
    if (shared !== 'copied') return
    const timer = setTimeout(() => setShared('none'), motion.hud.note)
    return () => clearTimeout(timer)
  }, [shared])

  const share = async () => {
    const address = new URL(path, window.location.origin).href
    if (coarse && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url: address })
        return
      } catch (error) {
        // The visitor closed the sheet: nothing more to do. Anything else: copy instead.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(address)
      setShared('copied')
      announce('Link copied')
    } catch {
      setUrl(address)
      setShared('manual')
      // Asked again with the field already there: the effect has nothing new to run for.
      field.current?.focus()
      field.current?.select()
      announce('Copy the link from the field')
    }
  }

  return (
    <>
      <Button small onClick={() => void share()}>
        {shared === 'copied' ? 'Link copied' : 'Share'}
      </Button>
      {shared === 'manual' && (
        <input
          ref={field}
          className="share-field"
          type="text"
          readOnly
          aria-label="Link"
          value={url}
        />
      )}
    </>
  )
}

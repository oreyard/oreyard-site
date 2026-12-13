"use client"

import { useLayoutEffect, useRef, useState } from "react"

/**
 * Inside the land: shows a person only if they stand in the part of the land you can see. The land
 * covers its box like a photo, so on a tall phone screen its sides are cut off, and someone standing
 * there would be cut in half with their name tag.
 */
export function InView({ x, half, landWidth, children }: { x: number; half: number; landWidth: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(true)
  useLayoutEffect(() => {
    const land = ref.current?.parentElement
    const box = land?.parentElement
    if (!land || !box) return
    const check = () => {
      // How many picture pixels either side of the middle are on screen.
      const seen = ((box.clientWidth / 2) * landWidth) / Math.max(land.clientWidth, 1)
      setShown(Math.abs(x) + half <= seen)
    }
    check()
    const observer = new ResizeObserver(check)
    observer.observe(box)
    return () => observer.disconnect()
  }, [x, half, landWidth])
  return (
    <div ref={ref} className="contents">
      {shown && children}
    </div>
  )
}

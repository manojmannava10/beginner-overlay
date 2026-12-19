import { useState } from 'react'
import { portraitUrl } from '../lib/dataDragon'

interface Props {
  championId: string
  name: string
  ddragonVersion: string | null | undefined
  size: number
}

/** Champion square from Data Dragon, with a plain placeholder if it can't load. */
export function Portrait({ championId, name, ddragonVersion, size }: Props): React.JSX.Element {
  const [failed, setFailed] = useState(false)
  const style = { width: size, height: size }

  if (!ddragonVersion || failed) {
    return (
      <span className="portrait portrait--placeholder" style={style} aria-hidden>
        {name.slice(0, 2)}
      </span>
    )
  }
  return (
    <img
      className="portrait"
      style={style}
      src={portraitUrl(ddragonVersion, championId)}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
    />
  )
}

import { Icon } from './Icon'
import { QuranStar } from './Loader'

export type Job = { by: 'share' | 'dl' | 'big' | 'all'; step: 'making' | 'done' | 'failed'; text: string; n?: number; of?: number }

/** The app's star, turned by whole layers so it keeps moving while the browser is busy drawing the picture. */
function TurningStar({ still }: { still?: boolean }) {
  return <span className={`mk-star${still ? ' still' : ''}`} aria-hidden><i /><i />{still ? <Icon name="ok" size={40} /> : <QuranStar />}</span>
}
/** Covers the card while its picture is being made. */
export function MakingCover({ job }: { job: Job | null }) {
  if (!job) return null
  return (
    <div className={`mk-cover ${job.step}`}>
      {job.step === 'failed' ? <span className="mk-x" aria-hidden><Icon name="x" size={30} /></span> : <TurningStar still={job.step === 'done'} />}
      <b>{job.text}</b>
      {job.of && job.of > 1 && <span className="mk-n" aria-hidden>{Array.from({ length: job.of }, (_, i) => <i key={i} className={i < job.n! ? 'on' : ''} />)}</span>}
    </div>
  )
}
/** The same news at the bottom of the screen when the card is scrolled out of sight (`show`); always read out to screen readers. */
export function MakingBar({ job, show }: { job: Job | null; show: boolean }) {
  return <div className={job && show ? 'mk-bar' : 'sr'} role="status">{job && <>{job.step === 'making' ? <Spin /> : <Icon name={job.step === 'done' ? 'ok' : 'x'} />}<span>{job.text}</span></>}</div>
}
export const Spin = () => <span className="spin" aria-hidden><i /><i /></span>

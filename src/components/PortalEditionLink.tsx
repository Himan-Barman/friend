import { editionHref, enterEdition, warmEditionFilm } from '../../shared/editionTransition'

export function PortalEditionLink({ className = '' }: { className?: string }) {
  const destination = `${import.meta.env.BASE_URL}valley/`
  return <a
    href={editionHref(destination)}
    data-edition-link="valley"
    title="Switch to Cherry Blossom Valley"
    aria-label="BestiePass — switch to Cherry Blossom Valley"
    onPointerEnter={() => { void warmEditionFilm() }}
    onFocus={() => { void warmEditionFilm() }}
    onClick={(event) => enterEdition(event, 'valley')}
    className={`portal-edition-link ${className}`}
  >
    <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FFE8F0] border-2 border-[#2D1E2F] flex items-center justify-center text-sm sm:text-base shrink-0" aria-hidden="true">🍓</span>
    <span className="font-display font-bold text-base sm:text-lg text-[#2D1E2F] truncate">
      BestiePass<span className="text-[#FF6B8B]">™</span>
    </span>
  </a>
}

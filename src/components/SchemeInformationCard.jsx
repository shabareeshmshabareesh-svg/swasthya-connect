import { ExternalLink, Volume2, Square, ShieldCheck, Calendar } from 'lucide-react'

export default function SchemeInformationCard({ scheme, tts }) {
  const speakText = `${scheme.schemeName}. ${scheme.description} Benefits: ${scheme.benefits} Eligibility: ${scheme.eligibility}`
  const isSpeaking = tts?.speakingId === scheme.id

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">{scheme.schemeName}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                scheme.stateApplicability === 'Karnataka'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-brand-50 text-brand-700'
              }`}
            >
              {scheme.stateApplicability}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-accent-600">
              <ShieldCheck size={12} aria-hidden />
              {scheme.verificationStatus === 'partial-verify-locally'
                ? 'Verify local circular'
                : 'Verified reference'}
            </span>
          </div>
        </div>

        {tts?.supported && (
          <button
            type="button"
            onClick={() => tts.speak(speakText, scheme.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            aria-label={isSpeaking ? `Stop reading ${scheme.schemeName}` : `Listen to ${scheme.schemeName}`}
          >
            {isSpeaking ? <Square size={13} aria-hidden /> : <Volume2 size={14} aria-hidden />}
            <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
          </button>
        )}
      </div>

      <p className="mt-3 text-sm text-slate-700">{scheme.description}</p>

      <dl className="mt-3 space-y-2 text-xs text-slate-600">
        <div>
          <dt className="font-semibold text-slate-800">Eligible beneficiaries:</dt>
          <dd>{scheme.intendedBeneficiaries}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-800">Eligibility:</dt>
          <dd>{scheme.eligibility}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-800">Benefits:</dt>
          <dd>{scheme.benefits}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-800">Required documents:</dt>
          <dd>{scheme.requiredDocuments}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-800">How to apply / get help:</dt>
          <dd>{scheme.applicationProcess}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <a
          href={scheme.officialSourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
        >
          <span>{scheme.officialSourceName}</span>
          <ExternalLink size={12} aria-hidden />
        </a>
        <span className="inline-flex items-center gap-1">
          <Calendar size={12} aria-hidden />
          Last verified: {scheme.lastVerifiedDate}
        </span>
      </div>
    </article>
  )
}

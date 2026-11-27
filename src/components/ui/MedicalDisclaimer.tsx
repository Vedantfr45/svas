import React from 'react';
import { ShieldAlert } from 'lucide-react';

export function MedicalDisclaimer() {
  return (
    <aside
      aria-label="Medical Disclaimer"
      className="glass-card p-5 sm:p-6 text-xs font-light text-zinc-400"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-4 w-4 text-zinc-400 mt-0.5 shrink-0" strokeWidth={1.25} aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-normal text-zinc-200">Public Health &amp; Medical Disclaimer</p>
          <p className="leading-relaxed">
            SVAS provides atmospheric data analysis and smog mitigation strategies based on public health and environmental literature. It is not personal medical diagnosis, treatment, or clinical advice. If you or family members experience acute chest tightness, wheezing, severe coughing, or breathlessness, seek immediate evaluation from a certified medical professional.
          </p>
        </div>
      </div>
    </aside>
  );
}

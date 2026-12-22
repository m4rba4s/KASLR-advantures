import React from 'react';

export const SuiteBar: React.FC = () => {
  const isSuite = import.meta.env.BASE_URL.startsWith('/labs/');
  const portalUrl = isSuite ? '/' : 'https://low-level-labs.org/';
  const aslrUrl = isSuite ? '/labs/aslr/' : 'https://low-level-labs.org/labs/aslr/';
  const ebpfUrl = isSuite ? '/labs/ebpf/' : 'https://low-level-labs.org/labs/ebpf/';
  const researchUrl = isSuite ? '/research/' : 'https://low-level-labs.org/research/';
  const writeupUrl = isSuite ? '/writeups/tls-serverhello/' : 'https://low-level-labs.org/writeups/tls-serverhello/';
  const contactUrl = `${portalUrl}#contact`;

  return (
    <div className="bg-[#070b13] border-b border-border/80 text-[11px] font-mono text-text-secondary">
      <div className="container mx-auto px-4 py-1.5 flex items-center justify-between gap-2 flex-wrap">
        <a
          href={portalUrl}
          className="flex flex-col leading-tight hover:text-text-primary transition-colors"
          title="Return to Low-Level Labs Home"
        >
          <span>LOW-LEVEL-LABS.ORG</span>
          <span className="text-[9px] tracking-[0.08em] text-text-secondary/60 mt-0.5">
            6D 65 6C 74 69 6E 67 5F 72 65 61 6C 69 74 79
          </span>
        </a>
        <nav className="flex items-center gap-1.5 flex-wrap" aria-label="Low-Level Labs Suite">
          <a
            href={portalUrl}
            className="px-2.5 py-0.5 rounded-full border border-transparent hover:border-border hover:text-text-primary transition-colors"
          >
            Audit Engine
          </a>
          <a
            href={aslrUrl}
            className="px-2.5 py-0.5 rounded-full border border-transparent hover:border-border hover:text-text-primary transition-colors"
          >
            ASLR Lab
          </a>
          <span className="px-2.5 py-0.5 rounded-full border border-accent-kernel/50 bg-accent-kernel/15 text-text-primary font-bold">
            &bull; KASLR Lab
          </span>
          <a
            href={ebpfUrl}
            className="px-2.5 py-0.5 rounded-full border border-transparent hover:border-border hover:text-text-primary transition-colors"
          >
            eBPF &amp; XDP Lab
          </a>
          <a
            href={researchUrl}
            className="px-2.5 py-0.5 rounded-full border border-transparent hover:border-border hover:text-text-primary transition-colors"
          >
            Research
          </a>
          <a
            href={writeupUrl}
            className="px-2.5 py-0.5 rounded-full border border-transparent hover:border-border hover:text-text-primary transition-colors"
          >
            Writeup
          </a>
        </nav>
        <a
          href={contactUrl}
          className="hover:text-text-primary transition-colors"
          title="Contact & Author Profile"
        >
          by{' '}
          <strong className="text-text-primary underline decoration-accent-kernel/50 underline-offset-2">
            the 0utspoken
          </strong>
        </a>
      </div>
    </div>
  );
};

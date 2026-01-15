export interface CveInfo {
  id: string;
  name: string;
  year: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  mitigation: string;
  references: string[];
}

export const CVE_DATABASE: Record<string, CveInfo> = {
  'pre-kernel-4.15': {
    id: 'N/A',
    name: 'kptr_restrict default',
    year: 2017,
    severity: 'medium',
    description: 'Before kernel 4.15, kptr_restrict defaulted to 0, exposing kernel pointers via /proc/kallsyms to all users.',
    mitigation: 'Set kernel.kptr_restrict=1 or 2 in sysctl.conf',
    references: [
      'https://www.kernel.org/doc/Documentation/sysctl/kernel.txt',
    ],
  },
  'CVE-2017-5972': {
    id: 'CVE-2017-5972',
    name: 'dmesg pointer leak',
    year: 2017,
    severity: 'medium',
    description: 'Various kernel subsystems log pointer values to dmesg, bypassing kptr_restrict protections.',
    mitigation: 'Set kernel.dmesg_restrict=1 and audit drivers for pointer leaks',
    references: [
      'https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2017-5972',
    ],
  },
  'CVE-2017-1000379': {
    id: 'CVE-2017-1000379',
    name: 'Stack Clash / DrK',
    year: 2017,
    severity: 'high',
    description: 'Timing side-channels in prefetch and memory access instructions can reveal kernel memory layout.',
    mitigation: 'Kernel page table isolation (KPTI), hardware mitigations',
    references: [
      'https://www.qualys.com/2017/06/19/stack-clash/stack-clash.txt',
      'https://gruss.cc/files/drk.pdf',
    ],
  },
  'CVE-2017-5753': {
    id: 'CVE-2017-5753',
    name: 'Spectre Variant 1',
    year: 2018,
    severity: 'critical',
    description: 'Bounds check bypass via speculative execution allows reading arbitrary memory through cache side-channels.',
    mitigation: 'Spectre mitigations (lfence, array_index_mask), microcode updates',
    references: [
      'https://spectreattack.com/',
      'https://meltdownattack.com/',
    ],
  },
  'CVE-2017-5754': {
    id: 'CVE-2017-5754',
    name: 'Meltdown',
    year: 2018,
    severity: 'critical',
    description: 'Out-of-order execution allows unprivileged reads of kernel memory, bypassing isolation.',
    mitigation: 'Kernel page table isolation (KPTI), hardware fixes',
    references: [
      'https://meltdownattack.com/',
    ],
  },
  'CVE-2020-8835': {
    id: 'CVE-2020-8835',
    name: 'eBPF Verifier Bypass',
    year: 2020,
    severity: 'high',
    description: 'ALU32 bounds tracking bug in eBPF verifier allows out-of-bounds memory access.',
    mitigation: 'Update to patched kernel version, restrict unprivileged eBPF',
    references: [
      'https://www.zerodayinitiative.com/blog/2020/4/8/cve-2020-8835-linux-kernel-privilege-escalation-via-improper-ebpf-program-verification',
    ],
  },
  'CVE-2021-3490': {
    id: 'CVE-2021-3490',
    name: 'eBPF ALU32 bounds propagation',
    year: 2021,
    severity: 'high',
    description: 'The eBPF ALU32 bounds tracking for bitwise ops on 32-bit bounds resulted in out-of-bounds access.',
    mitigation: 'Kernel update, kernel.unprivileged_bpf_disabled=1',
    references: [
      'https://www.openwall.com/lists/oss-security/2021/05/11/11',
    ],
  },
};

export const getCveInfo = (cveId: string): CveInfo | undefined => {
  return CVE_DATABASE[cveId];
};

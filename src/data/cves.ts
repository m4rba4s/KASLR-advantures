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
  'kptr-restrict': {
    id: 'kptr_restrict=0',
    name: 'Exposed /proc/kallsyms',
    year: 2011,
    severity: 'medium',
    description: 'Introduced in Linux 2.6.38; when kernel.kptr_restrict=0 (distro-dependent default), /proc/kallsyms exposes raw kernel symbol addresses. Linux 4.15 added %p pointer hashing separately.',
    mitigation: 'Set kernel.kptr_restrict=1 or 2 in sysctl.conf',
    references: [
      'https://docs.kernel.org/admin-guide/sysctl/kernel.html',
    ],
  },
  'CVE-2018-7273': {
    id: 'CVE-2018-7273',
    name: 'dmesg kernel pointer leak',
    year: 2018,
    severity: 'medium',
    description: 'The show_floppy function in drivers/block/floppy.c (Linux kernel <= 4.15.4) logged internal kernel pointer addresses to dmesg via printk, allowing local users to bypass KASLR.',
    mitigation: 'Update Linux kernel > 4.15.4, set kernel.dmesg_restrict=1, and audit %p printk callers',
    references: [
      'https://nvd.nist.gov/vuln/detail/CVE-2018-7273',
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

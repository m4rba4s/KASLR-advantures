import type { LevelConfig } from '../types';

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Loose Lips',
    subtitle: '/proc/kallsyms Leak',
    story: `The target is running an older system with a misconfigured kernel.
The administrator never bothered to set kernel.kptr_restrict, leaving all kernel symbols exposed to any user on the system.

This is your easiest target - the kernel is literally telling you where everything is.`,
    objective: 'Find the kernel base address by reading /proc/kallsyms. Look for _text or startup_64 - these mark the beginning of the kernel.',
    theory: `KASLR (Kernel Address Space Layout Randomization) adds entropy to the kernel's base address at boot time. On x86_64, the kernel typically loads at 0xffffffff81000000 + random_offset.

/proc/kallsyms exposes all kernel symbol addresses. When kptr_restrict=0 (default on older kernels), these addresses are visible to all users.

Key symbols at kernel base:
- startup_64: Entry point at offset 0x0
- _text: Start of kernel text section
- _stext: Start of kernel code`,
    cveReference: 'kptr_restrict=0 (sysctl misconfig; %p hashing added in Linux 4.15)',
    hints: [
      'Use cat /proc/kallsyms to view the kernel symbol table',
      'Look for symbols like startup_64 or _text - they mark the kernel base',
      'The kernel base ends in 000 (page-aligned) and starts with 0xffffffff8',
    ],
    tools: ['terminal', 'procfs'],
  },
  {
    id: 2,
    name: 'Chatty Kernel',
    subtitle: 'dmesg Pointer Leak',
    story: `The admin got smarter and enabled kptr_restrict. Now /proc/kallsyms shows zeros.

But they forgot about dmesg... The kernel loves to log, and sometimes it logs a bit too much. Driver initialization messages, USB device connections, ACPI events - any of these might leak a kernel pointer.`,
    objective: 'Search through dmesg output for leaked kernel pointers. Calculate the kernel base using known symbol offsets.',
    theory: `Even with kptr_restrict enabled, kernel pointers can leak through:
- dmesg/printk output from drivers
- USB device manufacturer strings
- ACPI table dumps
- Error messages with stack traces
- Debug info from various subsystems

To find the base: leaked_address - known_offset = kernel_base

Common leaked symbols and their typical offsets:
- USB structures: around 0xc23450
- ACPI roots: around 0xd10000
- Network devices: around 0xc80000`,
    cveReference: 'CVE-2018-7273 (floppy dmesg pointer leak)',
    hints: [
      'Search dmesg for hex addresses starting with ffffffff8',
      'Use the offset calculator - if you see 0xffffffff81c23450, subtract 0xc23450',
      'USB and ACPI messages are common leak sources',
    ],
    tools: ['terminal', 'dmesg', 'calculator'],
  },
  {
    id: 3,
    name: 'Timing is Everything',
    subtitle: 'Prefetch Side-Channel',
    story: `All obvious information leaks have been patched. No kallsyms, no dmesg pointers, no debug info.

But the CPU never lies about timing. The prefetch instruction behaves differently for mapped vs unmapped memory - and that difference is measurable. Even without read access, you can detect WHERE the kernel lives.`,
    objective: 'Use prefetch timing measurements to detect which addresses are mapped. The kernel range will show consistently faster timing.',
    theory: `Side-channel attacks exploit observable differences in execution:

PREFETCH timing:
- Mapped page: ~40-60 cycles (may hit cache)
- Unmapped page: ~180-300 cycles (page fault handling)

The attack:
1. Scan potential kernel addresses (0xffffffff80000000 - 0xffffffffc0000000)
2. For each address, measure prefetch timing
3. Statistical analysis reveals mapped regions
4. The kernel text section shows consistent "fast" timing

This works because:
- PREFETCH doesn't cause visible page faults
- But the MMU still checks page tables
- The timing difference leaks mapping information`,
    cveReference: 'CVE-2017-1000379 (DrK attack)',
    hints: [
      'Start scanning around 0xffffffff81000000 - the default kernel base',
      'Look for a sharp transition from slow (~200 cycles) to fast (~50 cycles)',
      'The kernel base is 2MB aligned (ends in 00000 or 200000)',
    ],
    tools: ['terminal', 'timing-scanner', 'timing-graph'],
  },
  {
    id: 4,
    name: 'Debug Me',
    subtitle: '/sys/kernel/debug Infoleak',
    story: `Someone mounted debugfs and left it world-readable. This debugging filesystem contains detailed kernel internals - page tables, memory mappings, and more.

Debugfs was designed for kernel developers, not production systems. But here it is, exposed and waiting.`,
    objective: 'Explore the debugfs filesystem and find files that reveal kernel addresses.',
    theory: `debugfs (/sys/kernel/debug) is a special filesystem for kernel debugging:

Interesting files that may leak addresses:
- /sys/kernel/debug/kernel_page_tables - virtual memory layout
- /sys/kernel/debug/x86/pat_memtype_list - memory type ranges
- /sys/kernel/debug/kprobes/list - probe locations
- /sys/kernel/debug/tracing/* - function traces

Each of these files may contain kernel addresses that bypass KASLR.

Why this exists:
- Kernel developers need visibility into kernel state
- Performance analysis requires address information
- Normally restricted, but misconfigurations happen`,
    cveReference: 'debugfs misconfigurations',
    hints: [
      'Start by listing /sys/kernel/debug to see available files',
      'kernel_page_tables shows memory layout including kernel text',
      'pat_memtype_list shows physical memory type ranges',
    ],
    tools: ['terminal', 'debugfs-browser'],
  },
  {
    id: 5,
    name: "Spectre's Ghost",
    subtitle: 'Cache Timing Side-Channel',
    story: `Modern CPUs speculate. They guess what code will execute next and start running it before the branch is decided. When they guess wrong, they roll back - but the cache remembers.

This is the ghost that haunts silicon: Spectre. Even code that "never runs" leaves traces.`,
    objective: 'Use cache timing to detect which bytes the speculative execution accessed. Reconstruct kernel addresses from the cache side-channel.',
    theory: `Spectre exploits speculative execution:

1. Train the branch predictor to expect "in bounds"
2. Provide out-of-bounds index during speculation
3. Speculative execution reads kernel memory
4. CPU rolls back execution, but cache is modified
5. Time cache access to determine what was read

Simplified model:
- 256 cache lines for each possible byte value
- Speculative execution accesses cache[secret_byte]
- After rollback, measure timing for all 256 lines
- The fast line reveals the secret byte

Real Spectre requires:
- Precise timing (rdtsc or similar)
- Branch predictor training
- Gadget finding in victim code`,
    cveReference: 'CVE-2017-5753 (Spectre v1), CVE-2017-5754 (Meltdown)',
    hints: [
      'Watch the cache visualization - one line will show faster access',
      'Train the branch predictor with "safe" values first',
      'Each successful measurement leaks one byte of the address',
    ],
    tools: ['terminal', 'cache-visualizer', 'spectre-simulator'],
  },
  {
    id: 6,
    name: 'eBPF Escape',
    subtitle: 'Verifier Bypass',
    story: `The final challenge. eBPF is a safe, in-kernel virtual machine - or so they claim.

The verifier checks every program for safety: bounded loops, valid memory access, no arbitrary kernel reads. But verifiers have bugs, and bugs have exploits.

Can you craft a program that passes verification but breaks the rules?`,
    objective: 'Write an eBPF program that exploits the ALU32 truncation bug to bypass the verifier and leak kernel addresses.',
    theory: `eBPF (extended Berkeley Packet Filter):
- In-kernel VM for safe code execution
- Verifier statically analyzes all programs
- Tracks register values and bounds
- Rejects unsafe operations

The ALU32 bug (simplified):
- Verifier tracks 64-bit register bounds
- ALU32 operations truncate to 32-bit
- But verifier may not update bounds correctly
- Attacker creates 32-bit value, shifts to 64-bit
- Verifier thinks value is small, but it's actually large

Exploitation:
BPF_MOV64_IMM(R0, 1)      // R0 = 1 (verifier: 1)
BPF_ALU32_IMM(LSH, R0, 0) // R0 = 1 (verifier forgets upper bits)
BPF_ALU64_IMM(LSH, R0, 32)// R0 = 0x100000000 (verifier: still thinks small)
// Now R0 can be used for OOB access`,
    cveReference: 'CVE-2020-8835, CVE-2021-3490',
    hints: [
      'The verifier tracks bounds but can lose precision on ALU32 operations',
      'Try: set a value with MOV, manipulate with ALU32, then shift left by 32',
      'The goal is to make the verifier think your value is small when it\'s actually large',
    ],
    tools: ['terminal', 'ebpf-editor', 'verifier-output', 'registers'],
  },
];

export const getLevelById = (id: number): LevelConfig | undefined => {
  return LEVELS.find(level => level.id === id);
};

import type { KernelSimulator } from './kernel';
import type { FileSystemEntry } from '../types';

export interface ProcFsConfig {
  kptrRestrict: 0 | 1 | 2;
  dmesgRestrict: boolean;
}

export class ProcFsSimulator {
  private kernel: KernelSimulator;
  private config: ProcFsConfig;

  constructor(kernel: KernelSimulator, config: Partial<ProcFsConfig> = {}) {
    this.kernel = kernel;
    this.config = {
      kptrRestrict: config.kptrRestrict ?? 0,
      dmesgRestrict: config.dmesgRestrict ?? false,
    };
  }

  setKptrRestrict(value: 0 | 1 | 2): void {
    this.config.kptrRestrict = value;
  }

  // Read /proc/kallsyms
  readKallsyms(lines: number = 50, offset: number = 0): string[] {
    const symbols = this.kernel.getSymbols();
    const result: string[] = [];

    const slicedSymbols = symbols.slice(offset, offset + lines);

    for (const sym of slicedSymbols) {
      if (this.config.kptrRestrict > 0) {
        // Pointers hidden - show zeros
        result.push(`0000000000000000 ${sym.type} ${sym.name}`);
      } else {
        // Pointers visible
        const addr = this.kernel.getSymbolAddress(sym.name);
        if (addr !== null) {
          result.push(`${addr.toString(16).padStart(16, '0')} ${sym.type} ${sym.name}`);
        }
      }
    }

    return result;
  }

  // Generate realistic dmesg output with potential leaks
  readDmesg(level: number = 2): string[] {
    const base = this.kernel.getBase();
    const lines: string[] = [];

    // Boot messages (no leaks)
    lines.push('[    0.000000] Linux version 5.4.0-generic (gcc version 9.3.0) #1 SMP');
    lines.push('[    0.000000] Command line: BOOT_IMAGE=/vmlinuz root=/dev/sda1 kaslr');
    lines.push('[    0.000000] x86/fpu: Supporting XSAVE feature 0x001: x87 floating point');
    lines.push('[    0.000000] x86/fpu: Supporting XSAVE feature 0x002: SSE registers');
    lines.push('[    0.000000] x86/fpu: xstate_offset[2]: 576, xstate_sizes[2]: 256');
    lines.push('[    0.000000] BIOS-provided physical RAM map:');
    lines.push('[    0.000000] BIOS-e820: [mem 0x0000000000000000-0x000000000009fbff] usable');
    lines.push('[    0.000000] BIOS-e820: [mem 0x0000000000100000-0x00000000bffdffff] usable');
    lines.push('[    0.000000] NX (Execute Disable) protection: active');

    // Memory info
    lines.push('[    0.000000] Memory: 8042956K/8388088K available');
    lines.push('[    0.000000] SLUB: HWalign=64, Order=0-3, MinObjects=0, CPUs=4, Nodes=1');
    lines.push('[    0.000000] rcu: Hierarchical RCU implementation.');

    // CPU init
    lines.push('[    0.004000] smpboot: CPU0: Intel(R) Core(TM) i7-8565U CPU @ 1.80GHz');
    lines.push('[    0.004000] Performance Events: PEBS fmt3+, Skylake events');
    lines.push('[    0.004000] ... version:                5');
    lines.push('[    0.004000] ... bit width:              48');

    // ACPI
    lines.push('[    0.020000] ACPI: Core revision 20190816');
    lines.push('[    0.030000] ACPI: Added _OSI(Module Device)');
    lines.push('[    0.030000] ACPI: Added _OSI(Processor Device)');

    // PCI
    lines.push('[    0.100000] PCI: Using configuration type 1 for base access');
    lines.push('[    0.150000] PCI: MMCONFIG for domain 0000 [bus 00-ff] at [mem 0xe0000000-0xefffffff]');

    // The leak! (only in level 2+)
    if (level >= 2) {
      // USB driver leak
      const usbOffset = 0xc23450n;
      const usbAddr = base + usbOffset;
      lines.push(`[    1.234567] usb 1-1: Manufacturer: ${usbAddr.toString(16)}`);

      // ACPI leak
      const acpiOffset = 0xd10000n;
      const acpiAddr = base + acpiOffset;
      lines.push(`[    1.345678] ACPI: PCI Root Bridge [PCI0] (domain 0000 [bus 00-ff]) @ ${acpiAddr.toString(16)}`);
      lines.push(`[    1.345680] acpi PNP0A08:00: _OSC: OS supports [ExtendedConfig ASPM ClockPM Segments MSI]`);

      // Another potential leak
      const netOffset = 0xc80000n;
      const netAddr = base + netOffset;
      lines.push(`[    2.456789] e1000e: Intel(R) PRO/1000 Network Driver - ${netAddr.toString(16)}`);
    }

    // More normal messages
    lines.push('[    2.500000] systemd[1]: Detected architecture x86-64.');
    lines.push('[    2.510000] systemd[1]: Set hostname to <target>.');
    lines.push('[    2.600000] systemd[1]: Reached target Swap.');
    lines.push('[    3.000000] systemd[1]: Started Login Service.');
    lines.push('[    3.100000] systemd[1]: Reached target Multi-User System.');

    // Random runtime messages
    lines.push('[   45.000000] audit: type=1400 audit(1609459200.000:1): apparmor="STATUS"');
    lines.push('[   60.000000] wlp2s0: associated');
    lines.push('[  120.000000] CPU0: Core temperature above threshold');
    lines.push('[  180.000000] [drm] GPU recovery. Restarting gfx engine...');

    return lines;
  }

  // Read various /proc files
  readFile(path: string): string | null {
    const handlers: Record<string, () => string> = {
      '/proc/version': () => 'Linux version 5.4.0-generic (gcc version 9.3.0) #1 SMP',
      '/proc/cmdline': () => 'BOOT_IMAGE=/vmlinuz root=/dev/sda1 ro quiet splash kaslr',
      '/proc/cpuinfo': () => this.getCpuInfo(),
      '/proc/meminfo': () => this.getMemInfo(),
      '/proc/modules': () => this.getModules(),
      '/proc/sys/kernel/kptr_restrict': () => this.config.kptrRestrict.toString(),
      '/proc/sys/kernel/dmesg_restrict': () => this.config.dmesgRestrict ? '1' : '0',
    };

    return handlers[path]?.() ?? null;
  }

  private getCpuInfo(): string {
    return `processor       : 0
vendor_id       : GenuineIntel
cpu family      : 6
model           : 142
model name      : Intel(R) Core(TM) i7-8565U CPU @ 1.80GHz
stepping        : 11
cpu MHz         : 1800.000
cache size      : 8192 KB
physical id     : 0
siblings        : 8
core id         : 0
cpu cores       : 4
flags           : fpu vme de pse tsc msr pae mce cx8 apic sep mtrr pge mca cmov pat pse36 clflush dts acpi mmx fxsr sse sse2 ss ht tm pbe syscall nx pdpe1gb rdtscp lm constant_tsc art arch_perfmon pebs bts rep_good nopl xtopology nonstop_tsc cpuid aperfmperf tsc_known_freq pni pclmulqdq dtes64 monitor ds_cpl vmx smx est tm2 ssse3 sdbg fma cx16 xtpr pdcm pcid sse4_1 sse4_2 x2apic movbe popcnt tsc_deadline_timer aes xsave avx f16c rdrand lahf_lm abm 3dnowprefetch cpuid_fault epb invpcid_single ssbd ibrs ibpb stibp ibrs_enhanced tpr_shadow vnmi flexpriority ept vpid fsgsbase tsc_adjust bmi1 avx2 smep bmi2 erms invpcid mpx rdseed adx smap clflushopt intel_pt xsaveopt xsavec xgetbv1 xsaves dtherm ida arat pln pts hwp hwp_notify hwp_act_window hwp_epp md_clear flush_l1d arch_capabilities`;
  }

  private getMemInfo(): string {
    return `MemTotal:        8042956 kB
MemFree:         2048576 kB
MemAvailable:    4096000 kB
Buffers:          256000 kB
Cached:          1536000 kB
SwapTotal:       4194304 kB
SwapFree:        4194304 kB`;
  }

  private getModules(): string {
    const moduleBase = 0xffffffffa0000000n + this.kernel.getKaslrOffset();

    // Only show module addresses if kptr_restrict allows
    const addr = this.config.kptrRestrict > 0
      ? '0000000000000000'
      : moduleBase.toString(16).padStart(16, '0');

    return `nvidia_uvm 1048576 0 - Live ${addr}
nvidia_drm 53248 0 - Live ${addr}
nvidia_modeset 1232896 1 nvidia_drm, Live ${addr}
nvidia 35315712 2 nvidia_uvm,nvidia_modeset, Live ${addr}
i915 2134016 3 - Live ${addr}
iwlwifi 315392 1 iwlmvm, Live ${addr}`;
  }

  // Get filesystem structure for browser
  getFilesystemTree(): FileSystemEntry {
    return {
      name: 'proc',
      type: 'directory',
      children: [
        { name: 'kallsyms', type: 'file', content: this.readKallsyms(100).join('\n') },
        { name: 'version', type: 'file', content: this.readFile('/proc/version') ?? '' },
        { name: 'cmdline', type: 'file', content: this.readFile('/proc/cmdline') ?? '' },
        { name: 'cpuinfo', type: 'file', content: this.readFile('/proc/cpuinfo') ?? '' },
        { name: 'meminfo', type: 'file', content: this.readFile('/proc/meminfo') ?? '' },
        { name: 'modules', type: 'file', content: this.readFile('/proc/modules') ?? '' },
        {
          name: 'sys',
          type: 'directory',
          children: [
            {
              name: 'kernel',
              type: 'directory',
              children: [
                { name: 'kptr_restrict', type: 'file', content: this.config.kptrRestrict.toString() },
                { name: 'dmesg_restrict', type: 'file', content: this.config.dmesgRestrict ? '1' : '0' },
                { name: 'randomize_va_space', type: 'file', content: '2' },
              ],
            },
          ],
        },
      ],
    };
  }
}

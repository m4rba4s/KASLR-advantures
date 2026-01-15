import type { KernelSimulator } from './kernel';
import type { FileSystemEntry } from '../types';

export class DebugFsSimulator {
  private kernel: KernelSimulator;

  constructor(kernel: KernelSimulator) {
    this.kernel = kernel;
  }

  // Generate kernel page tables output
  private getKernelPageTables(): string {
    const base = this.kernel.getBase();
    const endText = base + 0xa00000n; // _etext
    const endData = base + 0x1600000n; // _edata
    const endBss = base + 0x1a00000n; // _end

    return `---[ User Space ]---
0x0000000000000000-0x00007fffffffffff     128T  user

---[ Kernel Space ]---
0xffff800000000000-0xffff87ffffffffff       8T  guard hole

---[ LDT remap ]---
0xffff880000000000-0xffff88003fffffff       1G  pmd

---[ Direct Mapping of all physical memory ]---
0xffff888000000000-0xffffc87fffffffff      64T  pte

---[ vmalloc/ioremap space ]---
0xffffc90000000000-0xffffe8ffffffffff      32T  pte

---[ vmemmap ]---
0xffffea0000000000-0xffffeaffffffffff       1T  pte

---[ Kernel Text Mapping ]---
0x${base.toString(16)}-0x${endText.toString(16)}      10M  ro x
0x${endText.toString(16)}-0x${endData.toString(16)}      12M  ro NX
0x${endData.toString(16)}-0x${endBss.toString(16)}       4M  rw NX

---[ Modules ]---
0xffffffffa0000000-0xffffffffff5fffff    1526M  pte

---[ End of Kernel ]---`;
  }

  // Generate PAT memtype list
  private getPatMemtypeList(): string {
    const base = this.kernel.getBase();
    const end = base + 0x2000000n;

    return `PAT memtype list:
req_type   eff_type     start              end
uncached   uncached     0x00000000         0x000fffff
write-back write-back   0x00100000         0xbfffffff
write-back write-back   0x${base.toString(16)}  0x${end.toString(16)}
uncached   uncached     0xfe000000         0xffffffff`;
  }

  // Generate kprobes list
  private getKprobesList(): string {
    const base = this.kernel.getBase();
    const symbols = [
      { name: 'do_sys_open', offset: 0x2f6b0n },
      { name: '__x64_sys_execve', offset: 0x2fa00n },
      { name: 'tcp_v4_connect', offset: 0x8d0000n },
    ];

    return symbols
      .map((s) => {
        const addr = base + s.offset;
        return `${addr.toString(16).padStart(16, '0')}  k  ${s.name}+0x0`;
      })
      .join('\n');
  }

  // Generate tracing info
  private getTracingBufferSizeKb(): string {
    return '1408';
  }

  private getTracingAvailableTracers(): string {
    return 'blk function_graph function nop';
  }

  // Read debugfs file
  readFile(path: string): string | null {
    const handlers: Record<string, () => string> = {
      '/sys/kernel/debug/kernel_page_tables': () => this.getKernelPageTables(),
      '/sys/kernel/debug/x86/pat_memtype_list': () => this.getPatMemtypeList(),
      '/sys/kernel/debug/kprobes/list': () => this.getKprobesList(),
      '/sys/kernel/debug/tracing/buffer_size_kb': () => this.getTracingBufferSizeKb(),
      '/sys/kernel/debug/tracing/available_tracers': () => this.getTracingAvailableTracers(),
      '/sys/kernel/debug/tracing/current_tracer': () => 'nop',
    };

    return handlers[path]?.() ?? null;
  }

  // Get filesystem structure
  getFilesystemTree(): FileSystemEntry {
    return {
      name: 'debug',
      type: 'directory',
      children: [
        { name: 'kernel_page_tables', type: 'file', content: this.getKernelPageTables() },
        {
          name: 'x86',
          type: 'directory',
          children: [
            { name: 'pat_memtype_list', type: 'file', content: this.getPatMemtypeList() },
          ],
        },
        {
          name: 'kprobes',
          type: 'directory',
          children: [
            { name: 'list', type: 'file', content: this.getKprobesList() },
            { name: 'enabled', type: 'file', content: '1' },
          ],
        },
        {
          name: 'tracing',
          type: 'directory',
          children: [
            { name: 'buffer_size_kb', type: 'file', content: this.getTracingBufferSizeKb() },
            { name: 'available_tracers', type: 'file', content: this.getTracingAvailableTracers() },
            { name: 'current_tracer', type: 'file', content: 'nop' },
            { name: 'tracing_on', type: 'file', content: '0' },
          ],
        },
        {
          name: 'dynamic_debug',
          type: 'directory',
          children: [
            { name: 'control', type: 'file', content: '# filename:lineno [module]function flags format' },
          ],
        },
        {
          name: 'acpi',
          type: 'directory',
          children: [
            { name: 'apei', type: 'directory', children: [] },
            { name: 'ec', type: 'directory', children: [] },
          ],
        },
        {
          name: 'bdi',
          type: 'directory',
          children: [],
        },
        {
          name: 'block',
          type: 'directory',
          children: [],
        },
      ],
    };
  }
}

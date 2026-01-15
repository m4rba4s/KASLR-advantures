import type { KernelSymbol } from '../types';

// Simplified Linux kernel symbol table (offsets from text base)
// These are representative symbols for educational purposes
export const LINUX_KERNEL_SYMBOLS: KernelSymbol[] = [
  // Core text symbols
  { name: 'startup_64', offset: 0x0n, type: 'T' },
  { name: 'secondary_startup_64', offset: 0x30n, type: 'T' },
  { name: 'verify_cpu', offset: 0xe0n, type: 'T' },
  { name: '_text', offset: 0x0n, type: 'T' },
  { name: '_stext', offset: 0x200n, type: 'T' },

  // System call table
  { name: 'sys_call_table', offset: 0x1400n, type: 'R' },
  { name: '__x64_sys_read', offset: 0x2f4e0n, type: 'T' },
  { name: '__x64_sys_write', offset: 0x2f5a0n, type: 'T' },
  { name: '__x64_sys_open', offset: 0x2f6b0n, type: 'T' },
  { name: '__x64_sys_close', offset: 0x2f7c0n, type: 'T' },
  { name: '__x64_sys_mmap', offset: 0x2f8d0n, type: 'T' },
  { name: '__x64_sys_execve', offset: 0x2fa00n, type: 'T' },

  // Memory management
  { name: 'vmalloc', offset: 0x1e4a00n, type: 'T' },
  { name: 'vfree', offset: 0x1e4d00n, type: 'T' },
  { name: 'kmalloc', offset: 0x1e5000n, type: 'T' },
  { name: 'kfree', offset: 0x1e5400n, type: 'T' },
  { name: 'copy_from_user', offset: 0x8f000n, type: 'T' },
  { name: 'copy_to_user', offset: 0x8f200n, type: 'T' },

  // Scheduler
  { name: 'schedule', offset: 0x10c000n, type: 'T' },
  { name: 'wake_up_process', offset: 0x10c400n, type: 'T' },
  { name: '__schedule', offset: 0x10c800n, type: 'T' },

  // Security/credentials
  { name: 'prepare_creds', offset: 0xae000n, type: 'T' },
  { name: 'commit_creds', offset: 0xae400n, type: 'T' },
  { name: 'prepare_kernel_cred', offset: 0xae800n, type: 'T' },

  // Module handling
  { name: 'module_alloc', offset: 0x1f0000n, type: 'T' },
  { name: '__request_module', offset: 0x1f0400n, type: 'T' },

  // Interrupt handlers
  { name: 'do_IRQ', offset: 0x14000n, type: 'T' },
  { name: 'common_interrupt', offset: 0x14200n, type: 'T' },
  { name: 'apic_timer_interrupt', offset: 0x14400n, type: 'T' },

  // Process management
  { name: 'do_fork', offset: 0x82000n, type: 'T' },
  { name: 'do_exit', offset: 0x84000n, type: 'T' },
  { name: '_do_fork', offset: 0x82800n, type: 'T' },

  // File operations
  { name: 'vfs_read', offset: 0x2a0000n, type: 'T' },
  { name: 'vfs_write', offset: 0x2a0400n, type: 'T' },
  { name: 'vfs_open', offset: 0x2a0800n, type: 'T' },

  // Network
  { name: 'sock_create', offset: 0x8c0000n, type: 'T' },
  { name: 'sock_sendmsg', offset: 0x8c0400n, type: 'T' },
  { name: 'sock_recvmsg', offset: 0x8c0800n, type: 'T' },

  // Crypto
  { name: 'crypto_alloc_base', offset: 0x4a0000n, type: 'T' },
  { name: 'crypto_destroy_tfm', offset: 0x4a0400n, type: 'T' },

  // eBPF
  { name: 'bpf_prog_create', offset: 0x1c0000n, type: 'T' },
  { name: 'bpf_prog_destroy', offset: 0x1c0400n, type: 'T' },
  { name: '__bpf_prog_run', offset: 0x1c0800n, type: 'T' },

  // Data symbols
  { name: 'init_task', offset: 0xc15040n, type: 'D' },
  { name: 'init_cred', offset: 0xc53820n, type: 'D' },
  { name: 'linux_banner', offset: 0xa00000n, type: 'R' },
  { name: 'boot_cpu_data', offset: 0xc00000n, type: 'D' },
  { name: 'jiffies', offset: 0x1604000n, type: 'D' },

  // BSS symbols
  { name: 'init_thread_union', offset: 0x1800000n, type: 'B' },
  { name: '__bss_start', offset: 0x1600000n, type: 'B' },
  { name: '__bss_stop', offset: 0x1a00000n, type: 'B' },

  // End markers
  { name: '_etext', offset: 0xa00000n, type: 'T' },
  { name: '_edata', offset: 0x1600000n, type: 'D' },
  { name: '_end', offset: 0x1a00000n, type: 'B' },
];

// Known offsets for specific kernel versions (for dmesg leak calculations)
export const KNOWN_OFFSETS: Record<string, bigint> = {
  // USB subsystem
  'usb_bus_list': 0xc23450n,
  'usb_generic_driver': 0xc24500n,

  // ACPI
  'acpi_root': 0xd10000n,
  'acpi_bus_type': 0xd10400n,

  // PCI
  'pci_root_buses': 0xe20000n,
  'pci_bus_type': 0xe20400n,

  // Network
  'init_net': 0xc80000n,
  'loopback_dev': 0xc80800n,

  // Commonly leaked in dmesg
  'printk_ringbuffer': 0x1800000n,
  'log_buf': 0x1800200n,

  // Drivers
  'driver_ktype': 0xb00000n,
  'bus_ktype': 0xb00200n,
};

// Debug file contents patterns
export const DEBUG_PATTERNS = {
  kernel_page_tables: [
    '---[ Low Kernel Mapping ]---',
    '0xffff880000000000-0xffffc87fffffffff',
    '---[ vmalloc() Area ]---',
    '0xffffc90000000000-0xffffe8ffffffffff',
    '---[ Kernel Text Mapping ]---',
  ],
  pat_memtype_list: [
    'PAT memtype list:',
    'write-back @ 0x{BASE}-0x{END}',
    'uncached @ 0x00000000-0x000fffff',
  ],
};
